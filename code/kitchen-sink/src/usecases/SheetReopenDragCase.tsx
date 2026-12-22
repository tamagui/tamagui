import { useState } from 'react'
import { Button, Paragraph, Sheet, YStack } from 'tamagui'

/**
 * A sheet that remounts its children on every open, inside a parent that does
 * not render again while the sheet is open. The drag surface then renders once
 * per open, so its responder must be attached from that first render.
 */
export function SheetReopenDragCase() {
  const [open, setOpen] = useState(false)

  return (
    <YStack gap="4" padding="4">
      <Button data-testid="reopen-drag-trigger" onPress={() => setOpen(true)}>
        Open
      </Button>
      <Paragraph data-testid="reopen-drag-open">{open ? 'open' : 'closed'}</Paragraph>

      <Sheet
        modal
        open={open}
        onOpenChange={setOpen}
        transition="quick"
        dismissOnSnapToBottom
        unmountChildrenWhenHidden
        snapPoints={[50]}
      >
        <Sheet.Overlay opacity="0.5 enter:0 exit:0" />
        <Sheet.Handle data-testid="reopen-drag-handle" height={24} />
        <Sheet.Container padding="4" data-testid="reopen-drag-frame">
          <Sheet.Background bg="background" />
          <Button data-testid="reopen-drag-close" onPress={() => setOpen(false)}>
            Close
          </Button>
        </Sheet.Container>
      </Sheet>
    </YStack>
  )
}
