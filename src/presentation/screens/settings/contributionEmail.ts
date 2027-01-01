import { Platform } from "react-native";
import * as Device from "expo-device";

import modelLock from "../../../../model.lock.json";
import type { ReadingStat } from "../../../ports/services/ReadingStats";
import { APP_VERSION } from "../../../utils/appConstants";
import type { Translations } from "../../i18n";

export const CONTACT_EMAIL = "contact.hemea@gmail.com";

const seconds = (ms: number | undefined): string =>
  ms === undefined ? "–" : `${(ms / 1000).toFixed(1)} s`;

/** Tout ce que contiendra le brouillon : l'écran affiche ce même texte. */
export function describeStats(
  stats: ReadingStat[],
  t: Translations["contribute"]
): string {
  const device = [
    Device.modelName,
    Device.modelId && `(${Device.modelId})`,
    Device.totalMemory && t.memory(Math.round(Device.totalMemory / 1024 ** 3)),
  ]
    .filter(Boolean)
    .join(" ");
  const system = Platform.OS === "ios" ? "iOS" : "Android";
  return [
    `${t.device} ${device || "–"}`,
    `${t.system} ${system} ${Device.osVersion ?? "–"}`,
    `${t.app} ${APP_VERSION}`,
    `${t.model} ${modelLock.revision ?? "–"}`,
    ...stats.map((stat, index) =>
      [
        `\n${t.reading(index + 1)} ${t.outcomes[stat.outcome]}`,
        t.size(stat.pages, stat.words),
        `${t.text} ${seconds(stat.textMs)}`,
        `${t.loading} ${seconds(stat.loadMs)}`,
        `${t.analysis} ${seconds(stat.modelMs)}`,
      ].join("\n- ")
    ),
  ].join("\n");
}

export function contributionMailto(
  summary: string,
  t: Translations["contribute"]
): string {
  const subject = encodeURIComponent(t.emailSubject);
  const body = encodeURIComponent(`${t.emailIntro}\n\n${summary}\n`);
  return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
}
