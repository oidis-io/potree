/*! ******************************************************************************************************** *
 *
 * Copyright 2026 Oidis
 *
 * SPDX-License-Identifier: BSD-2-Clause
 * The BSD-2-Clause license for this file can be found in the LICENSE.txt file included with this distribution
 * or at https://spdx.org/licenses/BSD-2-Clause.html#licenseText
 *
 * ********************************************************************************************************* */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { initLocalization, localizationOptions } from "../src/viewer/LocalizationSettings.js";

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const translations = {
    en: readFileSync(join(repositoryRoot, "resources/lang/en/translation.json"), "utf8"),
    cs: readFileSync(join(repositoryRoot, "resources/lang/cs/translation.json"), "utf8")
};

function loadI18next() {
    const pending = [];

    class FakeRequest {
        open(method, url) {
            this.url = url;
        }

        setRequestHeader() {
        }

        send() {
            pending.push(this);
        }
    }

    const sandbox = {
        XMLHttpRequest: FakeRequest,
        navigator: { language: "en" },
        document: { cookie: "", getElementsByTagName: () => [], createElement: () => ({}) },
        location: { search: "", href: "http://localhost/", hash: "" },
        console,
        setTimeout,
        clearTimeout
    };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(readFileSync(join(repositoryRoot, "libs/i18next/i18next.js"), "utf8"), sandbox);

    const answerNewestFirst = (status) => {
        while (pending.length > 0) {
            const request = pending.pop();
            const language = request.url.match(/\/lang\/([^/]+)\//)[1];
            if (!(language in translations)) {
                throw new Error("Unexpected translation request: " + request.url);
            }
            request.readyState = 4;
            request.status = status;
            request.responseText = status === 200 ? translations[language] : "";
            request.onreadystatechange();
        }
    };
    return { i18next: sandbox.i18n, answerNewestFirst };
}

test("translations resolve from the resource path, not from the page URL", () => {
    assert.equal(localizationOptions("/r").resGetPath, "/r/lang/__lng__/__ns__.json");
});

test("nothing is preloaded unless asked for", () => {
    assert.deepEqual(localizationOptions("/r").preload, []);
});

test("English is the initial and the fallback language", () => {
    const options = localizationOptions("/r");
    assert.equal(options.lng, "en");
    assert.equal(options.fallbackLng, "en");
});

test("a given preload list passes through unchanged", () => {
    const languages = ["en", "cs", "sk"];
    assert.deepEqual(localizationOptions("/r", languages).preload, ["en", "cs", "sk"]);
});

test("the viewer is ready only after the initial language has loaded", () => {
    const { i18next, answerNewestFirst } = loadI18next();
    let ready = false;
    initLocalization(i18next, "/r", () => {
        ready = true;
    });
    assert.equal(ready, false);
    answerNewestFirst(200);
    assert.equal(ready, true);
});

test("a language set once the viewer is ready survives a late initial response", () => {
    const { i18next, answerNewestFirst } = loadI18next();
    initLocalization(i18next, "/r", () => i18next.setLng("cs", () => {}));
    answerNewestFirst(200);
    assert.equal(i18next.lng(), "cs");
    assert.equal(i18next.t("zbysek.navigationCube.top"), "NAHOŘE");
});

test("the viewer becomes ready even when the initial language file fails to load", () => {
    const { i18next, answerNewestFirst } = loadI18next();
    let ready = false;
    initLocalization(i18next, "/r", () => {
        ready = true;
    });
    answerNewestFirst(404);
    assert.equal(ready, true);
});
