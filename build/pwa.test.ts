import { describe, expect, it } from "vitest";
import { APP_BASE, cacheId, cleanupScriptSource, pwaOptions } from "./pwa";

// Runs the cleanup script like the service worker does, with fake caches
async function cachesLeftAfterCleanup(version: string, names: string[]): Promise<string[]> {
  let onActivate: (event: { waitUntil: (work: Promise<unknown>) => void }) => void = () =>
    undefined;
  const left = new Set(names);
  const fakeCaches = {
    keys: () => Promise.resolve([...left]),
    delete: (name: string) => Promise.resolve(left.delete(name)),
  };
  const fakeSelf = {
    addEventListener: (_type: string, listener: typeof onActivate) => {
      onActivate = listener;
    },
  };
  new Function("self", "caches", cleanupScriptSource(version))(fakeSelf, fakeCaches);
  const work: Promise<unknown>[] = [];
  onActivate({ waitUntil: (promise) => work.push(promise) });
  await Promise.all(work);
  return [...left];
}

describe("cache names", () => {
  it("are tied to the version", () => {
    expect(cacheId("0.3.0")).toBe("ccarf-0.3.0");
    expect(pwaOptions("0.3.0").workbox?.cacheId).toBe("ccarf-0.3.0");
  });

  it("are cleaned up for older versions and for the cache of the old app", async () => {
    const left = await cachesLeftAfterCleanup("0.3.0", [
      "ccarf-0.2.0",
      "ccarf-0.2.0-precache-v2-https://example.org/ccar-f-study/",
      "ccarf-0.3.0-precache-v2-https://example.org/ccar-f-study/",
      "ccarf-0.3.0-runtime",
      "other-app-cache",
    ]);
    expect(left).toEqual([
      "ccarf-0.3.0-precache-v2-https://example.org/ccar-f-study/",
      "ccarf-0.3.0-runtime",
      "other-app-cache",
    ]);
  });

  it("do not mistake a longer version for the current one", async () => {
    const left = await cachesLeftAfterCleanup("0.3.0", ["ccarf-0.3.01-precache-v2-x"]);
    expect(left).toEqual([]);
  });
});

describe("manifest and service worker settings", () => {
  const options = pwaOptions("0.3.0");

  it("keep the app inside its folder on GitHub Pages", () => {
    expect(options.manifest).toMatchObject({ scope: APP_BASE, start_url: APP_BASE });
  });

  it("let the learner decide when a new version takes over", () => {
    expect(options.registerType).toBe("prompt");
  });

  it("describe an app that opens like a normal app and has a maskable icon", () => {
    const manifest = options.manifest;
    if (!manifest) throw new Error("manifest missing");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons?.some((icon) => icon.purpose === "maskable")).toBe(true);
  });

  it("falls back to the start page offline and imports the cleanup script", () => {
    expect(options.workbox?.navigateFallback).toBe(`${APP_BASE}index.html`);
    expect(options.workbox?.importScripts).toContain("sw-cleanup.js");
  });
});
