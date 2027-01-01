import { useEffect, useState } from "react";
import { useRouter, useSegments } from "expo-router";
import { useUseCases } from "../contexts/UseCasesContext";

/**
 * Envoie vers la création de profil tant qu'il n'y en a pas : au démarrage, et
 * après une réinitialisation de la base.
 */
export function useProfileGuard(): { checking: boolean } {
  const router = useRouter();
  const isOnboarding = useSegments()[0] === "onboarding";
  const { bundle, isReady } = useUseCases();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!isReady || !bundle) return;
    let isCurrent = true;

    bundle.retrieveUserProfileUseCase
      .execute()
      .catch((error) => {
        // Illisible ne veut pas dire absent : ne pas en faire créer un second.
        console.error("Failed to read the profile", error);
        return undefined;
      })
      .then((profile) => {
        if (!isCurrent) return;
        if (profile === null && !isOnboarding) router.replace("/onboarding");
        setChecking(false);
      });
    return () => {
      isCurrent = false;
    };
    // Seulement au (re)démarrage : pas à chaque changement d'écran.
  }, [isReady, bundle]);

  return { checking };
}
