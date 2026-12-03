import { render } from '@testing-library/react'
import React, { useState } from 'react'
import {
  assertComboboxOption,
  getComboboxButton,
  getComboboxOptions,
} from '../../test-utils/accessibility-assertions'
import { click } from '../../test-utils/interactions'
import { Combobox } from './combobox'

let people = [
  { id: 1, name: 'alice', label: 'Alice' },
  { id: 2, name: 'bob', label: 'Bob' },
  { id: 3, name: 'charlie', label: 'Charlie' },
]

function readForm(form: HTMLFormElement): string[] {
  return [...new FormData(form).entries()].flatMap(([key, value]) => [key, String(value)])
}

describe('Combobox form identity keys (multiple, objects)', () => {
  it('keeps identity-based field names stable when the first selection is removed', async () => {
    let submissions: string[][] = []

    function Example() {
      let [value, setValue] = useState<(typeof people)[number][]>([people[1], people[2]])

      return (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            submissions.push(readForm(event.currentTarget))
          }}
        >
          <Combobox value={value} onChange={setValue} by="id" multiple name="assignee">
            <Combobox.Button>Trigger</Combobox.Button>
            <Combobox.Options>
              {people.map((person) => (
                <Combobox.Option key={person.id} value={person}>
                  {person.label}
                </Combobox.Option>
              ))}
            </Combobox.Options>
          </Combobox>
          <button id="submit" type="submit">
            submit
          </button>
        </form>
      )
    }

    render(<Example />)

    await click(document.getElementById('submit'))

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

    await click(getComboboxButton())
    let options = getComboboxOptions()
    assertComboboxOption(options[1], { selected: true })
    assertComboboxOption(options[2], { selected: true })

    await click(getComboboxOptions()[1]) // toggle bob off

    options = getComboboxOptions()
    assertComboboxOption(options[1], { selected: false })
    assertComboboxOption(options[2], { selected: true })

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
})
