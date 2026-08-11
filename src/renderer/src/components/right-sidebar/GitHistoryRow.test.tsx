import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { GitHistoryRow } from './GitHistoryRow'
import type { GitHistoryItemViewModel } from '../../../../shared/git-history-graph'

vi.mock('@/components/ui/tooltip', () => ({
  Tooltip: ({ children }: { children: ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  TooltipContent: ({ children, className }: { children: ReactNode; className?: string }) => (
    <span data-testid="commit-tooltip" className={className}>
      {children}
    </span>
  )
}))

vi.mock('./GitHistoryGraphSvg', () => ({
  GitHistoryGraphSvg: () => null,
  graphColor: () => 'var(--border)'
}))

const LONG_LINE =
  'Sources bin/lib/brew-context.sh, mirroring the brew-install update:'

function viewModel(overrides: Partial<GitHistoryItemViewModel> = {}): GitHistoryItemViewModel {
  return {
    historyItem: {
      id: '52ad492abcd',
      parentIds: [],
      subject: 'Fix tab overflow',
      message: `${LONG_LINE}\nBody line after the 72-column convention.`,
      displayId: '52ad492',
      author: 'Taylor',
      timestamp: new Date(2026, 5, 15, 12).getTime(),
      references: []
    },
    inputSwimlanes: [],
    outputSwimlanes: [],
    kind: 'node',
    ...overrides
  }
}

describe('GitHistoryRow commit tooltip', () => {
  it('renders the full commit message', () => {
    const markup = renderToStaticMarkup(
      <GitHistoryRow viewModel={viewModel()} expanded={false} />
    )

    expect(markup).toContain(LONG_LINE)
    expect(markup).toContain('Body line after the 72-column convention.')
  })

  it('keeps authored line breaks and does not soft-wrap before the 72-column limit', () => {
    const markup = renderToStaticMarkup(
      <GitHistoryRow viewModel={viewModel()} expanded={false} />
    )

    const tooltipClass = markup.match(/data-testid="commit-tooltip" class="([^"]*)"/)?.[1]
    expect(tooltipClass).toBeTruthy()
    // The base tooltip sets text-wrap: balance, which re-balances authored
    // lines; the commit tooltip must opt back into normal wrapping so a line
    // near the 72-column convention is not split before its own line ending.
    expect(tooltipClass).toContain('text-wrap')
    // Preserve explicit line breaks and whitespace in the message.
    expect(tooltipClass).toContain('whitespace-pre-wrap')
    // The old max-w-96 (24rem) soft-wrapped before 72 columns; the tooltip
    // must be wide enough for a conventional 72-column line to stay whole.
    expect(tooltipClass).not.toContain('max-w-96')
    expect(tooltipClass).toMatch(/max-w-\[?[0-9]+(?:ch|rem|px)\]?/)
  })
})
