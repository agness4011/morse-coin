import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PlayerName } from "@/app/PlayerName";

const meta = {
  title: "Radio/Player name",
  component: PlayerName,
  args: { nick: "Mina", country: "KR" },
} satisfies Meta<typeof PlayerName>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Member: Story = {};
export const Guest: Story = { args: { nick: "상대", country: undefined } };
