import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const swatches = [
  ["paper", "var(--paper)"],
  ["ink", "var(--ink)"],
  ["muted", "var(--muted)"],
  ["metal", "var(--metal)"],
  ["brass", "var(--brass)"],
  ["rule", "var(--rule)"],
  ["field", "var(--field)"],
  ["gold", "var(--gold)"],
  ["danger", "var(--danger)"],
  ["ok", "var(--ok)"],
  ["warn", "var(--warn)"],
] as const;

function Tokens() {
  return (
    <div style={{ display: "grid", gap: 32, maxWidth: 880 }}>
      <section>
        <h2>Color</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(120px,1fr))", gap: 12 }}>
          {swatches.map(([name, value]) => (
            <figure key={name} style={{ margin: 0 }}>
              <div style={{ height: 64, background: value, border: "1px solid var(--rule)" }} />
              <figcaption style={{ marginTop: 8, font: "12px var(--mono)" }}>{name}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section>
        <h2>Type</h2>
        <p style={{ font: "600 36px var(--display)", color: "var(--ink)", margin: 0 }}>Display · Space Grotesk</p>
        <p style={{ font: "16px var(--font-text)", margin: "8px 0" }}>Body · Paperlogy / Space Grotesk</p>
        <p style={{ font: "15px var(--mono)", margin: 0 }}>Mono · IBM Plex Mono · • − SOS</p>
      </section>
      <section>
        <h2>Activity</h2>
        <div style={{ display: "flex", gap: 6 }}>
          {[0, 1, 2, 3, 4].map(level => (
            <i key={level} style={{ width: 18, height: 18, background: `var(--activity-${level})` }} />
          ))}
        </div>
      </section>
    </div>
  );
}

const meta = {
  title: "Design system/Tokens",
  component: Tokens,
} satisfies Meta<typeof Tokens>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Overview: Story = {};
