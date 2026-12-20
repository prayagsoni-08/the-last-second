const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(require("node:path").join(__dirname, "..", "script.js"), "utf8");
const scope = vm.createContext({});
vm.runInContext(source.slice(source.indexOf("function isValidScore("), source.indexOf("async function saveLeaderboardScore(")), scope);
const valid = scope.isValidScore;
const base = {name:"Tester",gender:"BOY",total_time:450,accuracy:0.05,missed:40};
test("valid boundary scores",()=>{assert.ok(valid(base));assert.ok(valid({...base,missed:0,accuracy:0}));});
test("invalid scores are rejected",()=>{
 for(const change of [{name:" "},{name:"x".repeat(21)},{gender:"unknown"},{total_time:0},{total_time:Infinity},{accuracy:0.06},{accuracy:-1},{missed:-1},{missed:41},{missed:0.5},{missed:null}]) assert.equal(valid({...base,...change}),false,JSON.stringify(change));
});

test("stable submission ID prevents a duplicate after a lost response",async()=>{
 const snapshot={name:"Tester",gender:"boy",finalDone:true,finalAccuracy:0.02,levels:{4:{missed:5}},scoreSaved:false};
 let storedRow=null,calls=0;
 const mock={from(){return {
   async insert(row){calls++;if(!storedRow){storedRow={...row};return {error:{code:"network"}};}return {error:{code:"23505"}};},
   select(){return {eq(){return {async maybeSingle(){return {data:storedRow,error:null};}};}};}
 };}};
 const ctx=vm.createContext({save:snapshot,allFiveCleared:()=>true,totalTime:()=>450,crypto:{randomUUID:()=>"00000000-0000-4000-8000-000000000001"},supabaseClient:mock,persist(){},console:{warn(){},error(){}}});
 vm.runInContext(source.slice(source.indexOf("const submissionsInFlight"),source.indexOf("async function displayLeaderboard")),ctx);
 await ctx.saveLeaderboardScore();assert.equal(snapshot.scoreSaved,false);
 await ctx.saveLeaderboardScore();assert.equal(snapshot.scoreSaved,true);
 await ctx.saveLeaderboardScore();assert.equal(calls,2);assert.equal(snapshot.submissionId,storedRow.id);
});
