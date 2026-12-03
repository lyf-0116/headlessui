import { objectToFormEntries } from './form'

let people = [
  { id: 1, name: 'alice' },
  { id: 2, name: 'bob' },
]

let byIdKey = (_value: any, _index: number) => {
  let identity = _value?.id
  return identity === undefined || identity === null ? undefined : String(identity)
}

it('addresses object array entries by a stable identity key', () => {
  let entries = objectToFormEntries({ assignee: people }, null, [], byIdKey)

  expect(entries).toEqual([
    ['assignee[1][id]', '1'],
    ['assignee[1][name]', 'alice'],
    ['assignee[2][id]', '2'],
    ['assignee[2][name]', 'bob'],
  ])
})

it('keeps positional index keys for primitive array entries', () => {
  expect(objectToFormEntries({ assignee: ['bob', 'charlie'] }, null, [], byIdKey)).toEqual([
    ['assignee[0]', 'bob'],
    ['assignee[1]', 'charlie'],
  ])
})

it('falls back to the positional index when no identity is available', () => {
  let entries = objectToFormEntries(
    { assignee: [{ name: 'bob' }, { name: 'charlie' }] },
    null,
    [],
    byIdKey
  )

  expect(entries).toEqual([
    ['assignee[0][name]', 'bob'],
    ['assignee[1][name]', 'charlie'],
  ])
})

it('keeps serializing a single object without an extra identity layer', () => {
  expect(
    objectToFormEntries({ assignee: { id: 2, name: 'bob', label: 'Bob' } }, null, [], byIdKey)
  ).toEqual([
    ['assignee[id]', '2'],
    ['assignee[name]', 'bob'],
    ['assignee[label]', 'Bob'],
  ])
})
