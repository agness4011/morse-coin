import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useArgs } from "storybook/preview-api";
import { expect, fn } from "storybook/test";
import { MorsePad } from "@/app/MorsePad";
import "@/app/chat/chat.css";

const meta = {
  title: "Radio/Morse pad",
  component: MorsePad,
  args: { input: "", change: fn(), submit: fn(), label: "제출" },
  render: function Interactive(args) {
    const [,update] = useArgs();
    return <div className={args.separate ? "radio-panel chat-panel" : "radio-panel"}>
      <MorsePad {...args}
        change={input=>{ args.change(input); update({input}); }}
        submit={()=>{ args.submit(); update({input:""}); }}
        separate={args.separate && (()=>{ args.separate?.(); update({input:""}); })}/>
    </div>;
  },
} satisfies Meta<typeof MorsePad>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Practice: Story = {};
export const Locked: Story = { args: { input: "-.-", locked: true } };
export const Chat: Story = {
  args: { input: "...", reveal: true, separate: fn(), label: "보내기", limit: 6 },
  play: async ({canvas}) => {
    await expect(canvas.getByText("S")).toBeVisible();
  },
};
