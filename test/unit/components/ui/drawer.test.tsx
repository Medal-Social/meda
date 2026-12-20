import '@testing-library/jest-dom/vitest';
import { Popover } from '@base-ui/react/popover';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '../../../../src/components/ui/drawer.js';

function Uncontrolled({ direction }: { direction?: 'top' | 'bottom' | 'left' | 'right' }) {
  return (
    <Drawer direction={direction}>
      <DrawerTrigger>Open drawer</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Sheet</DrawerTitle>
          <DrawerDescription>Sheet body</DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          <DrawerClose>Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

/** Body styles a modal drawer must never leave behind once it has closed. */
function expectBodyReleased() {
  for (const el of [document.body, document.documentElement]) {
    expect(el.style.pointerEvents).toBe('');
    expect(el.style.position).toBe('');
    expect(el.style.overflow).toBe('');
    expect(el.style.top).toBe('');
  }
}

describe('Drawer (Base UI)', () => {
  it('opens from the trigger and closes from DrawerClose', async () => {
    render(<Uncontrolled />);

    fireEvent.click(screen.getByRole('button', { name: 'Open drawer' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sheet' });
    expect(dialog).toHaveAttribute('data-slot', 'drawer-content');
    expect(dialog).toHaveAccessibleDescription('Sheet body');

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each([
    ['bottom', 'down'],
    ['top', 'up'],
    ['left', 'left'],
    ['right', 'right'],
  ] as const)('maps direction="%s" to swipe direction "%s"', async (direction, swipe) => {
    render(<Uncontrolled direction={direction} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open drawer' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sheet' });
    expect(dialog).toHaveAttribute('data-swipe-direction', swipe);
    expect(dialog).toHaveAttribute('data-drawer-direction', direction);
    // Deprecated vaul attribute stays for existing selectors.
    expect(dialog).toHaveAttribute('data-vaul-drawer-direction', direction);
  });

  it('defaults to a bottom sheet that swipes down', async () => {
    render(<Uncontrolled />);
    fireEvent.click(screen.getByRole('button', { name: 'Open drawer' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sheet' });
    expect(dialog).toHaveAttribute('data-swipe-direction', 'down');
    // Safe-area padding on the bottom edge.
    expect(dialog.className).toContain('pb-[env(safe-area-inset-bottom)]');
  });

  it('reports Escape through onOpenChange for controlled drawers', async () => {
    const onOpenChange = vi.fn();
    render(
      <Drawer open onOpenChange={onOpenChange} direction="left">
        <DrawerContent>
          <DrawerTitle>Menu</DrawerTitle>
        </DrawerContent>
      </Drawer>
    );
    const dialog = await screen.findByRole('dialog', { name: 'Menu' });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it('releases <body> after closing: no pointer-events, position or scroll lock left', async () => {
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <Drawer open={open} onOpenChange={setOpen}>
            <DrawerContent>
              <DrawerTitle>Sheet</DrawerTitle>
              <button type="button" onClick={() => setOpen(false)}>
                Close
              </button>
            </DrawerContent>
          </Drawer>
        </>
      );
    }
    render(<Controlled />);
    const opener = screen.getByRole('button', { name: 'Open' });
    opener.focus();
    fireEvent.click(opener);
    await screen.findByRole('dialog', { name: 'Sheet' });
    // While open Base UI locks scroll but never blocks pointer events on body.
    expect(document.body.style.pointerEvents).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(expectBodyReleased);
    // Focus returns to the element that opened the drawer.
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('keeps a popover opened inside the drawer interactive', async () => {
    const onPick = vi.fn();
    render(
      <Drawer open direction="left">
        <DrawerContent>
          <DrawerTitle>Menu</DrawerTitle>
          <Popover.Root>
            <Popover.Trigger>Sections</Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner>
                <Popover.Popup>
                  <button type="button" onClick={onPick}>
                    Billing
                  </button>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </DrawerContent>
      </Drawer>
    );

    const drawer = await screen.findByRole('dialog', { name: 'Menu' });
    fireEvent.click(screen.getByRole('button', { name: 'Sections' }));
    const pick = await screen.findByRole('button', { name: 'Billing' });

    // The popover portals into the drawer's portal, not into a blocked <body>.
    const drawerPortal = drawer.closest('[data-slot="drawer-portal"]');
    expect(drawerPortal).not.toBeNull();
    expect(drawerPortal?.contains(pick)).toBe(true);
    expect(getComputedStyle(pick).pointerEvents).not.toBe('none');

    await act(async () => {
      fireEvent.pointerDown(pick);
      fireEvent.mouseDown(pick);
      fireEvent.pointerUp(pick);
      fireEvent.mouseUp(pick);
      fireEvent.click(pick);
    });
    expect(onPick).toHaveBeenCalledTimes(1);
    // Pressing inside the nested popup is not an outside press for the drawer.
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument();
  });
});
