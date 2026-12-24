import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { conceptOf } from '@/content'
import { buildChallenge } from '@/engine/challenge'
import { experimentOf } from '@/experiments'
import { ChallengeRunner } from '@/pages/ChallengeRunner'
import ConceptPage from '@/pages/ConceptPage'
import Dashboard from '@/pages/Dashboard'
import { Search } from '@/app/Search'
import Tutor from '@/app/Tutor'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'

const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/concept/:id/:tab?" element={<ConceptPage />} /><Route path="/dashboard" element={<Dashboard />} /><Route path="*" element={<p>elsewhere</p>} /></Routes></MemoryRouter>)
beforeEach(() => { useProgress.getState().reset(); useProgress.setState({ ready: true }); useUi.setState({ tutor: false, search: false, concept: null, challenge: null }) }); afterEach(cleanup)

describe('concept page without WebGL', () => {
  it('still teaches: parts can be inspected and are recorded', () => {
    at('/concept/heart'); expect(screen.getByRole('heading', { level: 1, name: /heart/i })).toBeInTheDocument(); expect(screen.getByText(/3D is not available/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Right atrium/ })); expect(useProgress.getState().records.heart.parts).toContain('Right atrium')
  })
  it('updates the model from a slider and resets it', () => {
    at('/concept/heart/experiment'); const s = screen.getAllByRole('slider')[0] as HTMLInputElement, was = s.value
    fireEvent.change(s, { target: { value: s.max } }); expect(s.value).toBe(s.max); fireEvent.click(screen.getByRole('button', { name: /Reset the experiment/ })); expect((screen.getAllByRole('slider')[0] as HTMLInputElement).value).toBe(was)
  })
  it('counts a level as read only after time to read it', () => { vi.useFakeTimers(); at('/concept/heart/understand'); expect(useProgress.getState().records.heart.levels).toEqual([]); vi.advanceTimersByTime(13000); expect(useProgress.getState().records.heart.levels).toEqual([0]); vi.useRealTimers() })
  it('shows a clear message for unknown concepts', () => { at('/concept/nope'); expect(screen.getByText(/not on the map/)).toBeInTheDocument() })
})
describe('challenge', () => {
  it('explains a wrong answer and reports the score', () => {
    const done = vi.fn(), items = buildChallenge(conceptOf('gravity')!, experimentOf('gravity'), 0).filter(x => x.type === 'choice').slice(0, 2)
    render(<ChallengeRunner items={items} onDone={done} onAgain={() => {}} footer={() => null} />)
    items.forEach((x, k) => { if (x.type !== 'choice') return; const pick = x.options.find(o => o.right === (k === 1))!; fireEvent.click(screen.getByText(pick.text)); fireEvent.click(screen.getByRole('button', { name: 'Check answer' })); expect(screen.getByText(k === 1 ? /^Correct/ : /^Not quite/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: /Next|result|Finish/i })) })
    expect(done).toHaveBeenCalledTimes(1); expect(done.mock.calls[0][0].right).toBe(1)
  })
})
describe('overlays and dashboard', () => {
  it('searches and opens with the keyboard', () => { useUi.setState({ search: true }); render(<MemoryRouter><Search /></MemoryRouter>); const i = screen.getByRole('combobox', { hidden: true }); fireEvent.change(i, { target: { value: 'gravty' } }); expect(within(screen.getByRole('listbox', { hidden: true })).getAllByRole('option', { hidden: true })[0]).toHaveTextContent('Gravity'); fireEvent.keyDown(i, { key: 'Enter' }); expect(useUi.getState().search).toBe(false) })
  it('says honestly that the guide is rule-based, and answers', async () => { useUi.setState({ tutor: true, concept: 'gravity' }); render(<MemoryRouter><Tutor /></MemoryRouter>); expect(screen.getByText(/not an AI model/)).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Explain it simply' })); expect(await screen.findByText(new RegExp(conceptOf('gravity')!.levels[0].slice(0, 25)))).toBeInTheDocument() })
  it('has an empty state, then reflects activity', () => { at('/dashboard'); expect(screen.getByText('Nothing here yet')).toBeInTheDocument(); cleanup(); useProgress.getState().open('heart'); useProgress.getState().attempt('heart', { score: 0.4, right: 2, total: 5 }); at('/dashboard'); expect(screen.getByText('Worth another look')).toBeInTheDocument(); expect(screen.getByText('2 of 5')).toBeInTheDocument() })
})
