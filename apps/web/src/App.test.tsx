import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {App} from "./App";
describe("DataWatch landing experience",()=>{it("communicates the observability product and labels sample telemetry",()=>{const html=renderToStaticMarkup(<App/>);expect(html).toContain("Trust the data");expect(html).toContain("ILLUSTRATIVE PREVIEW");expect(html).toContain("Revenue warehouse");});});
