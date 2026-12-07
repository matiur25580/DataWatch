import {describe,expect,it} from "vitest";
import {isTransactionUnavailable} from "./incident-mutation.js";

describe("incident transaction capability detection",()=>{
 it("recognizes MongoDB's transaction-not-supported server code",()=>{
  expect(isTransactionUnavailable({code:20,codeName:"IllegalOperation",message:"Transaction numbers are only allowed on a replica set member or mongos"})).toBe(true);
 });
 it("recognizes an explicit standalone MongoDB transaction error",()=>{
  expect(isTransactionUnavailable(new Error("Transaction numbers are only allowed on a replica set member or mongos"))).toBe(true);
 });
 it("does not misclassify unrelated database failures",()=>{
  expect(isTransactionUnavailable(new Error("MongoNetworkError: connection refused"))).toBe(false);
  expect(isTransactionUnavailable({code:11000,message:"duplicate key"})).toBe(false);
 });
});
