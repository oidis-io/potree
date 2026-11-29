/*! ******************************************************************************************************** *
 *
 * Copyright 2026 Oidis
 *
 * SPDX-License-Identifier: BSD-2-Clause
 * The BSD-2-Clause license for this file can be found in the LICENSE.txt file included with this distribution
 * or at https://spdx.org/licenses/BSD-2-Clause.html#licenseText
 *
 * ********************************************************************************************************* */

export function localizationOptions(resourcePath, preloadLanguages = []) {
    return {
        lng: "en",
        fallbackLng: "en",
        resGetPath: resourcePath + "/lang/__lng__/__ns__.json",
        preload: preloadLanguages,
        getAsync: true,
        debug: false
    };
}

// i18next 1.8 replaces its whole store whenever a load finishes, so a language switched before the initial load
// completes would be wiped by the late initial response; onReady therefore waits for that load (also when it fails).
export function initLocalization(i18next, resourcePath, onReady) {
    i18next.init(localizationOptions(resourcePath), () => onReady());
}
