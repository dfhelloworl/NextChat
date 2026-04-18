import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDebouncedCallback } from "use-debounce";
import Locale from "./locales";
import { usePromptStore } from "./store/prompt";

type Command = (param: string) => void;
interface Commands {
  fill?: Command;
  submit?: Command;
  mask?: Command;
  code?: Command;
  settings?: Command;
}

export function useCommand(commands: Commands = {}) {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    let shouldUpdate = false;
    searchParams.forEach((param, name) => {
      const commandName = name as keyof Commands;
      if (typeof commands[commandName] === "function") {
        commands[commandName]!(param);
        searchParams.delete(name);
        shouldUpdate = true;
      }
    });

    if (shouldUpdate) {
      setSearchParams(searchParams);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, commands]);
}

interface ChatCommands {
  new?: Command;
  newm?: Command;
  next?: Command;
  prev?: Command;
  clear?: Command;
  fork?: Command;
  del?: Command;
}

export type RenderPrompt = { title: string; content: string };

// Compatible with Chinese colon character "："
export const ChatCommandPrefix = /^[:：]/;

export function useChatCommand(commands: ChatCommands = {}) {
  function extract(userInput: string) {
    const match = userInput.match(ChatCommandPrefix);
    if (match) {
      return userInput.slice(1) as keyof ChatCommands;
    }
    return userInput as keyof ChatCommands;
  }

  function search(userInput: string): RenderPrompt[] {
    const input = extract(userInput);
    const desc = Locale.Chat.Commands;
    return Object.keys(commands)
      .filter((c) => c.startsWith(input))
      .map((c) => ({
        title: desc[c as keyof ChatCommands],
        content: ":" + c,
      }));
  }

  function match(userInput: string) {
    const command = extract(userInput);
    const matched = typeof commands[command] === "function";

    return {
      matched,
      invoke: () => matched && commands[command]!(userInput),
    };
  }

  return { match, search };
}

export interface UseSlashCommandOptions {
  commands: ChatCommands;
  disablePromptHint?: boolean;
  searchTextLimit?: number;
}

export interface UseSlashCommandReturn {
  hints: RenderPrompt[];
  setHints: React.Dispatch<React.SetStateAction<RenderPrompt[]>>;
  handleInput: (text: string) => void;
  handleSubmit: (userInput: string) => boolean;
  handlePromptSelect: (
    prompt: RenderPrompt,
    options: {
      setUserInput: (input: string) => void;
      focusInput: () => void;
    },
  ) => void;
  showAllPrompts: () => void;
  clearHints: () => void;
  hasHints: boolean;
}

export function useSlashCommand(
  options: UseSlashCommandOptions,
): UseSlashCommandReturn {
  const { commands, disablePromptHint = false, searchTextLimit = 30 } = options;

  const promptStore = usePromptStore();
  const [hints, setHints] = useState<RenderPrompt[]>([]);
  const chatCommands = useChatCommand(commands);

  const searchPrompts = useDebouncedCallback(
    (text: string) => {
      const matchedPrompts = promptStore.search(text);
      setHints(matchedPrompts);
    },
    100,
    { leading: true, trailing: true },
  );

  const handleInput = useCallback(
    (text: string) => {
      const n = text.trim().length;

      if (n === 0) {
        setHints([]);
      } else if (text.match(ChatCommandPrefix)) {
        setHints(chatCommands.search(text));
      } else if (!disablePromptHint && n < searchTextLimit) {
        if (text.startsWith("/")) {
          const searchText = text.slice(1);
          searchPrompts(searchText);
        }
      }
    },
    [chatCommands, disablePromptHint, searchTextLimit, searchPrompts],
  );

  const handleSubmit = useCallback(
    (userInput: string): boolean => {
      const matchCommand = chatCommands.match(userInput);
      if (matchCommand.matched) {
        setHints([]);
        matchCommand.invoke();
        return true;
      }
      return false;
    },
    [chatCommands],
  );

  const handlePromptSelect = useCallback(
    (
      prompt: RenderPrompt,
      options: {
        setUserInput: (input: string) => void;
        focusInput: () => void;
      },
    ) => {
      const { setUserInput, focusInput } = options;

      setTimeout(() => {
        setHints([]);

        const matchedChatCommand = chatCommands.match(prompt.content);
        if (matchedChatCommand.matched) {
          matchedChatCommand.invoke();
          setUserInput("");
        } else {
          setUserInput(prompt.content);
        }
        focusInput();
      }, 30);
    },
    [chatCommands],
  );

  const showAllPrompts = useCallback(() => {
    const allPrompts = promptStore.search("");
    setHints(allPrompts);
  }, [promptStore]);

  const clearHints = useCallback(() => {
    setHints([]);
  }, []);

  return {
    hints,
    setHints,
    handleInput,
    handleSubmit,
    handlePromptSelect,
    showAllPrompts,
    clearHints,
    hasHints: hints.length > 0,
  };
}
