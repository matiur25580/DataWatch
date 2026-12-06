import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {App} from "./App";
describe("DataWatch identity experience",()=>{it("renders account creation and tenant access guidance",()=>{const html=renderToStaticMarkup(<App/>);expect(html).toContain("Create your data workspace");expect(html).toContain("Organization-scoped roles");expect(html).toContain("IDENTITY &amp; ORGANIZATION TENANCY");});});
