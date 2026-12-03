import { render } from '@testing-library/react'
import React, { useState } from 'react'
import {
  assertListboxOption,
  getListboxButton,
  getListboxOptions,
} from '../../test-utils/accessibility-assertions'
import { click } from '../../test-utils/interactions'
import { Listbox } from './listbox'

let people = [
  { id: 1, name: 'alice', label: 'Alice' },
  { id: 2, name: 'bob', label: 'Bob' },
  { id: 3, name: 'charlie', label: 'Charlie' },
]

function readForm(form: HTMLFormElement) {
  return [...new FormData(form).entries()].flatMap(([key, value]) => [key, String(value)])
}

describe('Listbox form identity keys (multiple, objects)', () => {
  it('keeps identity-based field names stable when the first selection is removed', async () => {
    let submissions: string[][] = []

    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submissions.push(readForm(event.currentTarget))
        }}
      >
        <Listbox name="assignee" defaultValue={[people[1], people[2]]} by="id" multiple>
          <Listbox.Button>Trigger</Listbox.Button>
          <Listbox.Options>
            {people.map((person) => (
              <Listbox.Option key={person.id} value={person}>
                {person.label}
              </Listbox.Option>
            ))}
          </Listbox.Options>
        </Listbox>
        <button id="submit" type="submit">
          submit
        </button>
      </form>
    )

    await click(document.getElementById('submit'))

    // Initially bob (id 2) is at identity layer `[2]` and charlie (id 3) at
    // `[3]` — never at positional layers `[0]` / `[1]`.
    expect(submissions.at(-1)).toEqual([
      'assignee[2][id]',
      '2',
      'assignee[2][name]',
      'bob',
      'assignee[2][label]',
      'Bob',
      'assignee[3][id]',
      '3',
      'assignee[3][name]',
      'charlie',
      'assignee[3][label]',
      'Charlie',
    ])

    // Open the listbox and remove the first selected item (bob).
    await click(getListboxButton())
    let options = getListboxOptions()
    assertListboxOption(options[1], { selected: true }) // bob
    assertListboxOption(options[2], { selected: true }) // charlie

    await click(getListboxOptions()[1]) // toggle bob off

    options = getListboxOptions()
    assertListboxOption(options[1], { selected: false })
    assertListboxOption(options[2], { selected: true })

    // Submit again: charlie must still be archived under its own identity key
    // `assignee[3]` instead of shifting forward to `assignee[0]`.
    await click(document.getElementById('submit'))

    expect(submissions.at(-1)).toEqual([
      'assignee[3][id]',
      '3',
      'assignee[3][name]',
      'charlie',
      'assignee[3][label]',
      'Charlie',
    ])
  })

  it('keeps positional index keys for primitive string values', async () => {
    let submissions: string[][] = []

    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submissions.push(readForm(event.currentTarget))
        }}
      >
        <Listbox name="assignee" defaultValue={['bob', 'charlie']} multiple>
          <Listbox.Button>Trigger</Listbox.Button>
          <Listbox.Options>
            {['alice', 'bob', 'charlie'].map((name) => (
              <Listbox.Option key={name} value={name}>
                {name}
              </Listbox.Option>
            ))}
          </Listbox.Options>
        </Listbox>
        <button id="submit" type="submit">
          submit
        </button>
      </form>
    )

    await click(document.getElementById('submit'))

    expect(submissions.at(-1)).toEqual(['assignee[0]', 'bob', 'assignee[1]', 'charlie'])
  })

  it('updates the selected highlight when the `by` key changes', async () => {
    function Example({ by }: { by: 'id' | 'name' }) {
      let [value] = useState([{ id: 2, name: 'charlie' }])

      return (
        <Listbox name="assignee" value={value} onChange={() => {}} by={by} multiple>
          <Listbox.Button>Trigger</Listbox.Button>
          <Listbox.Options>
            {people.map((person) => (
              <Listbox.Option key={person.id} value={person}>
                {person.label}
              </Listbox.Option>
            ))}
          </Listbox.Options>
        </Listbox>
      )
    }

    let { rerender } = render(<Example by="id" />)

    await click(getListboxButton())

    // Value has id 2 (bob) but name "charlie". Matching by `id` highlights bob.
    let options = getListboxOptions()
    assertListboxOption(options[1], { selected: true })
    assertListboxOption(options[2], { selected: false })

    rerender(<Example by="name" />)

    // Switching the identity key to `name` must move the highlight to charlie.
    options = getListboxOptions()
    assertListboxOption(options[1], { selected: false })
    assertListboxOption(options[2], { selected: true })
  })

  it('keeps selection stable through toggle cycles with an inline comparator', async () => {
    let submissions: string[][] = []

    function Example() {
      let [value, setValue] = useState([people[1], people[2]])

      return (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            submissions.push(readForm(event.currentTarget))
          }}
        >
          <Listbox
            name="assignee"
            value={value}
            onChange={setValue}
            by={(a, z) => a.id === z.id}
            multiple
          >
            <Listbox.Button>Trigger</Listbox.Button>
            <Listbox.Options>
              {people.map((person) => (
                <Listbox.Option key={person.id} value={person}>
                  {person.label}
                </Listbox.Option>
              ))}
            </Listbox.Options>
          </Listbox>
          <button id="submit" type="submit">
            submit
          </button>
        </form>
      )
    }

    render(<Example />)

    await click(getListboxButton())

    // Remove bob, re-add bob, remove charlie, re-add charlie.
    await click(getListboxOptions()[1])
    assertListboxOption(getListboxOptions()[1], { selected: false })
    assertListboxOption(getListboxOptions()[2], { selected: true })

    await click(getListboxOptions()[1])
    assertListboxOption(getListboxOptions()[1], { selected: true })

    await click(getListboxOptions()[2])
    assertListboxOption(getListboxOptions()[2], { selected: false })

    await click(getListboxOptions()[2])
    assertListboxOption(getListboxOptions()[2], { selected: true })

    await click(document.getElementById('submit'))

    // The round-trip submits both selected people (positional keys are used
    // for a function comparator since it has no static identity key).
    expect(submissions.at(-1)).toEqual(
      expect.arrayContaining(['assignee[0][name]', 'bob', 'assignee[1][name]', 'charlie'])
    )
  })
})
