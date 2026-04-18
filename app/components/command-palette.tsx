import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { RenderPrompt } from "../command";
import styles from "./chat.module.scss";

export interface CommandPaletteProps {
  items: RenderPrompt[];
  onSelect: (item: RenderPrompt) => void;
}

export function CommandPalette(props: CommandPaletteProps) {
  const { items, onSelect } = props;
  const noItems = items.length === 0;
  const [selectIndex, setSelectIndex] = useState(0);
  const selectedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectIndex(0);
  }, [items.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (noItems || e.metaKey || e.altKey || e.ctrlKey) {
        return;
      }

      const changeIndex = (delta: number) => {
        e.stopPropagation();
        e.preventDefault();
        const nextIndex = Math.max(
          0,
          Math.min(items.length - 1, selectIndex + delta),
        );
        setSelectIndex(nextIndex);
        selectedRef.current?.scrollIntoView({
          block: "center",
        });
      };

      if (e.key === "ArrowUp") {
        changeIndex(1);
      } else if (e.key === "ArrowDown") {
        changeIndex(-1);
      } else if (e.key === "Enter") {
        const selectedItem = items.at(selectIndex);
        if (selectedItem) {
          onSelect(selectedItem);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [items.length, selectIndex, noItems, items, onSelect]);

  if (noItems) return null;
  return (
    <div className={styles["prompt-hints"]}>
      {items.map((item, i) => (
        <div
          ref={i === selectIndex ? selectedRef : null}
          className={clsx(styles["prompt-hint"], {
            [styles["prompt-hint-selected"]]: i === selectIndex,
          })}
          key={item.title + i.toString()}
          onClick={() => onSelect(item)}
          onMouseEnter={() => setSelectIndex(i)}
        >
          <div className={styles["hint-title"]}>{item.title}</div>
          <div className={styles["hint-content"]}>{item.content}</div>
        </div>
      ))}
    </div>
  );
}
