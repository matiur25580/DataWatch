import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {SloWorkspace} from "./SloWorkspace.js";
const organizations=[{id:"507f1f77bcf86cd799439011",name:"Northstar Data",role:"data_engineer"}];
describe("DataWatch SLO workspace",()=>{
 it("renders objective controls and clearly labels the evaluation boundary",()=>{
  const html=renderToStaticMarkup(<SloWorkspace token="test-token" organizations={organizations}/>);
  expect(html).toContain("Service-level objectives");
  expect(html).toContain("Create objective");
  expect(html).toContain("not a scheduled uptime monitor");
 });
 it("keeps objective creation controls hidden from read-only members",()=>{
  const html=renderToStaticMarkup(<SloWorkspace token="test-token" organizations={[{...organizations[0],role:"viewer"}]}/>);
  expect(html).toContain("Service-level objectives");
  expect(html).not.toContain("Create objective");
 });
});
