"use client";

import { useEffect, useState } from "react";
import { getCurrentUser } from "@/services/api";

type CurrentUserState = {
  userName: string;
  error: string | null;
};

export function useCurrentUser() {
  const [state, setState] = useState<CurrentUserState>({
    userName: "",
    error: null,
  });

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then(({ userName }) => {
        if (active) setState({ userName, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          userName: "",
          error:
            error instanceof Error
              ? error.message
              : "Could not load the signed-in user.",
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}

export function getUserInitials(userName: string) {
  const words = userName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}
