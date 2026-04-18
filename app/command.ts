import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Locale from "./locales";

export interface ShortcutCommand {
  key: string;
  title: string;
  description: string;
  systemPrompt: string;
}

export const shortcutCommands: ShortcutCommand[] = [
  {
    key: "translate",
    title: "翻译",
    description: "将文本翻译成指定语言",
    systemPrompt:
      "请将以下文本翻译成中文。如果文本已经是中文，请翻译成英文。请只输出翻译结果，不要输出其他内容：\n",
  },
  {
    key: "explain",
    title: "解释",
    description: "解释概念或代码",
    systemPrompt: "请详细解释以下内容，包括其定义、用途和关键要点：\n",
  },
  {
    key: "summarize",
    title: "总结",
    description: "总结长文本",
    systemPrompt: "请用简洁的语言总结以下内容，保留核心要点：\n",
  },
  {
    key: "code-review",
    title: "代码审查",
    description: "审查代码并提供改进建议",
    systemPrompt: "请审查以下代码，分析可能的问题、性能优化点和改进建议：\n",
  },
];

export function findShortcutCommand(
  input: string,
): ShortcutCommand | undefined {
  if (!input.startsWith("/")) return undefined;
  const commandKey = input.slice(1).toLowerCase().trim();
  return shortcutCommands.find((cmd) => cmd.key === commandKey);
}

export function searchShortcutCommands(input: string): ShortcutCommand[] {
  if (!input.startsWith("/")) return [];
  const searchText = input.slice(1).toLowerCase().trim();
  if (searchText === "") return shortcutCommands;
  return shortcutCommands.filter((cmd) =>
    cmd.key.toLowerCase().startsWith(searchText),
  );
}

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

  function search(userInput: string) {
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
