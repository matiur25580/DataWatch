import {describe,expect,it} from "vitest";
import {calculateSloMetrics} from "./slo.js";
describe("SLO error budget calculation",()=>{
 it("calculates achieved reliability and remaining error budget",()=>{
  expect(calculateSloMetrics({total:1000,compliant:995,targetPercent:99})).toMatchObject({achievedPercent:99.5,failedObservations:5,allowedFailures:10,remainingFailures:5,errorBudgetRemainingPercent:50,status:"met"});
 });
 it("marks an objective at risk when most of its budget is consumed",()=>{
  expect(calculateSloMetrics({total:1000,compliant:992,targetPercent:99}).status).toBe("at_risk");
 });
 it("marks an objective breached after its error budget is exhausted",()=>{
  expect(calculateSloMetrics({total:1000,compliant:989,targetPercent:99}).status).toBe("breached");
 });
 it("does not invent a percentage when no observations exist",()=>{
  expect(calculateSloMetrics({total:0,compliant:0,targetPercent:99})).toMatchObject({achievedPercent:null,status:"no_data",errorBudgetRemainingPercent:100});
 });
 it("clamps invalid counts and keeps budget remaining non-negative",()=>{
  expect(calculateSloMetrics({total:10,compliant:99,targetPercent:99})).toMatchObject({compliantObservations:10,failedObservations:0,remainingFailures:0});
 });
});
