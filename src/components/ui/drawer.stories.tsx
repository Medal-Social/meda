import { Popover } from '@base-ui/react/popover';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from './drawer.js';

const onPick = fn();

function SheetDemo() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <Drawer>
      <DrawerTrigger className="rounded-md border px-3 py-2 text-sm">Open sheet</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Sheet</DrawerTitle>
          <DrawerDescription>Swipe down on the handle to dismiss.</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-2 px-4">
          <Popover.Root>
            <Popover.Trigger className="rounded-md border px-3 py-2 text-left text-sm">
              {picked ?? 'Pick a section'}
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner sideOffset={4} className="z-50">
                <Popover.Popup className="flex flex-col rounded-md border bg-popover p-1 text-sm shadow-md">
                  {['Billing', 'Members'].map((section) => (
                    <button
                      key={section}
                      type="button"
                      className="rounded px-2 py-1 text-left hover:bg-accent"
                      onClick={() => {
                        onPick(section);
                        setPicked(section);
                      }}
                    >
                      {section}
                    </button>
                  ))}
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </div>
        <DrawerFooter>
          <DrawerClose className="rounded-md border px-3 py-2 text-sm">Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

const meta: Meta<typeof SheetDemo> = {
  title: 'Internal/Drawer',
  component: SheetDemo,
};
export default meta;

type Story = StoryObj<typeof SheetDemo>;

/** Body styles a modal drawer must never leave behind once it has closed. */
function expectBodyReleased(doc: Document) {
  for (const el of [doc.body, doc.documentElement]) {
    expect(el.style.pointerEvents).toBe('');
    expect(el.style.position).toBe('');
    expect(el.style.overflow).toBe('');
  }
}

/** Mouse drag: Base UI takes touch through touch events, a mouse through pointer events. */
function pointer(target: Element, type: string, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      clientX: x,
      clientY: y,
    })
  );
}

/** Swipe down on the handle dismisses the sheet and releases <body>. */
export const SwipeToDismiss: Story = {
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const canvas = within(canvasElement);
    const body = within(doc.body);
    const trigger = canvas.getByRole('button', { name: 'Open sheet' });
    await userEvent.click(trigger);
    const sheet = await body.findByRole('dialog', { name: 'Sheet' });
    // Let the open transition settle so the handle is on screen.
    await waitFor(() => expect(sheet.getAnimations()).toHaveLength(0), { timeout: 3000 });

    const handle = sheet.firstElementChild as HTMLElement;
    const rect = handle.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    let y = rect.top + rect.height / 2;
    pointer(handle, 'pointerdown', x, y);
    for (let step = 0; step < 12; step++) {
      y += 40;
      pointer(handle, 'pointermove', x, y);
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    pointer(handle, 'pointerup', x, y);

    await waitFor(() => expect(body.queryByRole('dialog', { name: 'Sheet' })).toBeNull(), {
      timeout: 3000,
    });
    await waitFor(() => expectBodyReleased(doc));
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

/** A popover opened inside the sheet takes taps; the sheet stays open. */
export const PopoverInside: Story = {
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const canvas = within(canvasElement);
    const body = within(doc.body);
    onPick.mockClear();
    await userEvent.click(canvas.getByRole('button', { name: 'Open sheet' }));
    const sheet = await body.findByRole('dialog', { name: 'Sheet' });
    await userEvent.click(within(sheet).getByRole('button', { name: 'Pick a section' }));
    await userEvent.click(await body.findByRole('button', { name: 'Members' }));
    await expect(onPick).toHaveBeenCalledWith('Members');
    await expect(within(sheet).getByRole('button', { name: 'Members' })).toBeVisible();
    await userEvent.click(within(sheet).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(body.queryByRole('dialog', { name: 'Sheet' })).toBeNull());
    await waitFor(() => expectBodyReleased(doc));
  },
};
