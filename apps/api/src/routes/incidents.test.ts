import {describe,expect,it} from "vitest";
import {canTransitionIncident,signalMatchesRule} from "./incidents.js";

describe("incident lifecycle",()=>{
 it("allows only explicit forward transitions and a documented reopen",()=>{
  expect(canTransitionIncident("open","acknowledged")).toBe(true);
  expect(canTransitionIncident("acknowledged","investigating")).toBe(true);
  expect(canTransitionIncident("investigating","resolved")).toBe(true);
  expect(canTransitionIncident("resolved","open")).toBe(true);
  expect(canTransitionIncident("open","resolved")).toBe(true);
  expect(canTransitionIncident("resolved","investigating")).toBe(false);
  expect(canTransitionIncident("open","open")).toBe(false);
 });
});
describe("alert rule signal matching",()=>{
 it.each([
  ["freshness",{freshnessStatus:"stale"},true],
  ["schema",{schemaStatus:"changed"},true],
  ["quality",{qualityStatus:"failed"},true],
  ["volume",{volumeStatus:"anomalous"},true],
  ["freshness",{freshnessStatus:"healthy"},false],
  ["schema",{schemaStatus:"unchanged"},false],
  ["quality",{qualityStatus:"passed"},false],
  ["volume",{volumeStatus:"normal"},false]
 ] as const)("matches %s only when its trigger state is present",(signal,statuses,expected)=>{
  expect(signalMatchesRule(signal,statuses)).toBe(expected);
 });
});
