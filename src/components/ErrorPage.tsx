// Fängt Programmfehler ab, damit statt einer leeren Seite ein Ausweg da ist.
import { Component, type ReactNode } from "react";
import { createBackup } from "../logic/backup";
import { copy } from "../logic/clipboard";
import { useStore } from "../store";
import { primary, secondary } from "./ui";

export default class ErrorPage extends Component<{ children: ReactNode }, { failed: boolean; copied?: boolean }> {
  state: { failed: boolean; copied?: boolean } = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-md space-y-4 px-4 pt-[calc(env(safe-area-inset-top)+4rem)]">
        <h1 className="text-3xl font-bold">Da ist etwas schiefgelaufen</h1>
        <p className="text-lg">Deine Projekte sind noch gespeichert. Sag bitte Fidel Bescheid.</p>
        <button className={primary} onClick={() => window.location.assign(import.meta.env.BASE_URL)}>
          Neu starten
        </button>
        <button
          className={secondary}
          onClick={async () => this.setState({ copied: await copy(createBackup(useStore.getState())) })}
        >
          {this.state.copied === undefined ? "Sicherung kopieren" : this.state.copied ? "Kopiert" : "Kopieren ging nicht"}
        </button>
      </main>
    );
  }
}
