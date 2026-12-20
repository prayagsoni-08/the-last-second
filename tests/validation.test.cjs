const test = require("node:test");
const assert = require("node:assert/strict");
const {isValidScore:valid,createLeaderboardService} = require("../src/leaderboard.mjs");
const Progress = require("../src/progress.mjs");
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
 const service=createLeaderboardService({getSave:()=>snapshot,allCleared:()=>true,getTotalTime:()=>450,cryptoProvider:{randomUUID:()=>"00000000-0000-4000-8000-000000000001"},client:mock,persist(){}});
 await service.submit();assert.equal(snapshot.scoreSaved,false);
 await service.submit();assert.equal(snapshot.scoreSaved,true);
 await service.submit();assert.equal(calls,2);assert.equal(snapshot.submissionId,storedRow.id);
});

test("progress unlocks sequentially and totals saved time",()=>{
 const save=Progress.emptySave(); save.name="Tester";
 assert.equal(Progress.nextTarget(save),1);
 assert.equal(Progress.isUnlocked(save,2),false);
 for(let n=1;n<=Progress.TOTAL;n++) save.levels[n]={time:n,missed:n===4?3:0};
 assert.equal(Progress.clearedCount(save),10);assert.equal(Progress.totalTime(save),55);
 assert.equal(Progress.totalMissed(save),3);assert.equal(Progress.nextTarget(save),11);
 save.finalDone=true;assert.equal(Progress.nextTarget(save),0);
});
test("progress round-trips through storage and handles invalid saves",()=>{
 const entries=new Map();const prior=globalThis.localStorage;
 globalThis.localStorage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)};
 try {const save=Progress.emptySave();save.name="Tester";save.levels[1]={time:2};Progress.writeSave(save);
 assert.deepEqual(Progress.loadSave(),save);Progress.clearSave();assert.equal(Progress.loadSave(),null);
 entries.set(Progress.SAVE_KEY,"{broken");assert.equal(Progress.loadSave(),null);
 } finally {globalThis.localStorage=prior;}
});

test("every door puzzle generator returns a usable puzzle",()=>{
 const {DOOR_PUZZLES,LEVELS}=require("../src/game-data.mjs");
 assert.equal(LEVELS.length,10);
 for(const generate of DOOR_PUZZLES){for(let i=0;i<10;i++){const p=generate();assert.ok(["left","right"].includes(p.answer));assert.ok(p.plates.left);assert.ok(p.plates.right);}}
});
test("all ten challenge entry points are exposed by the controller",()=>{
 const {createChallenges}=require("../src/challenges.mjs");
 const challenges=createChallenges({});assert.equal(Object.keys(challenges).length,10);
 for(const start of Object.values(challenges)) assert.equal(typeof start,"function");
});
