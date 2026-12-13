/* All built-in catalogs, in the order they are shown. Imported catalogs are added at runtime. */
import type { Catalog } from "../types";
import { CORE_CATALOG } from "./core";
import { DOMAIN_CATALOGS } from "./core-domains";
import { EXAM_GUIDE_SAMPLES } from "./exam-guide-samples";

export const BUILT_IN_CATALOGS: Catalog[] = [CORE_CATALOG, ...DOMAIN_CATALOGS, EXAM_GUIDE_SAMPLES];
