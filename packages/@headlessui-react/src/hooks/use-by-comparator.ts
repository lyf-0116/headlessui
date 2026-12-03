import { useCallback, useRef } from 'react'

export type ByComparator<T> =
  | (NonNullable<T> extends never ? string : keyof NonNullable<T> & string)
  | ((a: T, z: T) => boolean)

function defaultBy<T>(a: T, z: T) {
  if (
    a !== null &&
    z !== null &&
    typeof a === 'object' &&
    typeof z === 'object' &&
    'id' in a &&
    'id' in z
  ) {
    return a.id === z.id
  }

  return a === z
}

export function getByIdentity<T>(by: ByComparator<T> | undefined, value: T): unknown {
  if (typeof by === 'string') {
    let property = by as keyof T
    return value?.[property]
  }

  // The default comparator (`defaultBy`) compares objects by their `id` when
  // both values expose one, so use the same identity for form field keys.
  if (by === undefined && value !== null && typeof value === 'object' && 'id' in value) {
    return (value as { id: unknown }).id
  }

  // A function comparator can't be turned into a stable key, so callers fall
  // back to positional indices.
  return undefined
}

export function useByComparator<T>(by: ByComparator<T> = defaultBy) {
  // Keep the latest comparator in a ref while returning a stable callback.
  // Otherwise an inline `by` function would produce a new comparator on every
  // render, which would recreate every memoized selection callback downstream.
  let byRef = useRef(by)
  byRef.current = by

  return useCallback((a: T, z: T) => {
    let currentBy = byRef.current

    if (typeof currentBy === 'string') {
      let property = currentBy as keyof T
      return a?.[property] === z?.[property]
    }

    return currentBy(a, z)
  }, [])
}
