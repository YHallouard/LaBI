import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import type { ReferenceRange } from "../../domain/services/ReferenceRangeCalculator";
import { useUseCases } from "../contexts/UseCasesContext";

export type GetReferenceRange = (labKey: string, date: Date) => ReferenceRange;

export const isOutOfRange = (
  value: number | null | undefined,
  range: Partial<ReferenceRange>
): boolean =>
  value != null &&
  ((range.min !== undefined && value < range.min) ||
    (range.max !== undefined && value > range.max));

/**
 * Plages normales selon l'âge et le sexe du profil ; `null` tant qu'il se charge.
 * Relues à chaque retour sur l'écran : le profil a pu changer entre-temps.
 */
export function useReferenceRanges(): GetReferenceRange | null {
  const { bundle } = useUseCases();
  const useCase = bundle?.getReferenceRangeUseCase;
  const [getRange, setGetRange] = useState<GetReferenceRange | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!useCase) return;
      let isCurrent = true;
      // Un profil illisible donne les plages par défaut : `initialize` n'échoue pas.
      useCase.initialize().then(() => {
        // Une nouvelle fonction à chaque lecture, pour que l'écran se redessine.
        if (isCurrent) {
          setGetRange(
            () => (labKey: string, date: Date) => useCase.execute(labKey, date)
          );
        }
      });
      return () => {
        isCurrent = false;
      };
    }, [useCase])
  );

  return getRange;
}
