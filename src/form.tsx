import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useControllableState } from './internal/state.js'
import { useRequest } from './internal/request.js'

type Names<V> = Extract<keyof V, string>
type TextName<V> = {
  [K in Names<V>]: V[K] extends string ? string extends V[K] ? K : never : never
}[Names<V>]

type Fields<V, T> = Partial<Record<Names<V>, T>>
export type FormErrors<V> = Fields<V, string>
type Response<V> = FormErrors<V> | void

// Field names can come from an external schema, including "constructor".
function fields<V, T>(source?: Fields<V, T>): Fields<V, T> {
  return Object.assign(Object.create(null), source)
}

export interface FormOptions<V extends object> {
  defaultValues: V
  values?: V
  onValuesChange?: (values: V) => void
  validate?: (values: V) => FormErrors<V>
  validateOn?: 'blur' | 'change' | 'submit'
  onSubmit: (values: V, signal: AbortSignal) => Response<V> | Promise<Response<V>>
  onInvalid?: (errors: FormErrors<V>) => void
  onError?: (error: unknown) => void
}

export interface FormState<V extends object> {
  values: V
  errors: FormErrors<V>
  touched: Fields<V, boolean>
  dirty: boolean
  valid: boolean
  pending: boolean
  status: 'idle' | 'pending' | 'invalid' | 'success' | 'error'
  error: unknown
  setValue: <K extends Names<V>>(name: K, value: V[K]) => void
  touch: (name: Names<V>) => void
  text: (name: TextName<V>) => { value: string; onChangeText: (value: string) => void; onBlur: () => void }
  submit: () => Promise<void>
  reset: () => void
}

export interface FormProps<V extends object> extends FormOptions<V> {
  children: (state: FormState<V>) => ReactNode
}

function sameValues<V extends object>(a: V, b: V) {
  if (a === b) return true
  const keys = Object.keys(a) as Names<V>[]
  return keys.length === Object.keys(b).length && keys.every((key) =>
    Object.prototype.hasOwnProperty.call(b, key) && Object.is(a[key], b[key]))
}

export function useForm<V extends object>({
  defaultValues, values: controlled, onValuesChange, validate, validateOn = 'blur', onSubmit, onInvalid, onError,
}: FormOptions<V>): FormState<V> {
  const [values, update] = useControllableState(controlled, defaultValues, onValuesChange)
  const [touched, setTouched] = useState(() => fields<V, boolean>())
  const [submitted, setSubmitted] = useState(false)
  const [status, setStatus] = useState<FormState<V>['status']>('idle')
  const [error, setError] = useState<unknown>(null)
  const [remote, setRemote] = useState<FormErrors<V>>({})
  const latest = useRef(values)
  const request = useRequest()
  const clearResult = () => {
    request.abort()
    setStatus('idle')
    setError(null)
    setRemote({})
  }

  // A controlled owner can also replace a draft while a save is in flight.
  useLayoutEffect(() => {
    if (!sameValues(latest.current, values)) clearResult()
    latest.current = values
  }, [values])

  const setValue: FormState<V>['setValue'] = (name, value) => {
    if (Object.is(latest.current[name], value)) return
    const next = { ...latest.current, [name]: value }
    if (controlled === undefined) {
      latest.current = next
      clearResult()
    }
    update(next)
  }
  const touch = (name: Names<V>) => setTouched((previous) => {
    if (previous[name]) return previous
    const next = fields<V, boolean>(previous)
    next[name] = true
    return next
  })
  const reset = () => {
    clearResult()
    setTouched(fields<V, boolean>())
    setSubmitted(false)
    if (!sameValues(defaultValues, latest.current)) update(defaultValues)
    if (controlled === undefined) latest.current = defaultValues
  }
  const submit = async () => {
    const signal = request.begin()
    if (!signal) return
    setSubmitted(true)
    setRemote({})
    setError(null)
    const snapshot = latest.current
    const invalid = (errors: FormErrors<V>, source: 'local' | 'server') => {
      if (!request.finish(signal)) return
      setStatus('invalid')
      // Local messages belong to the current validator and can change with locale.
      if (source === 'server') setRemote(errors)
      onInvalid?.(errors)
    }
    const local = validate?.(snapshot)
    if (local && Object.values(local).some(Boolean)) return invalid(local, 'local')
    setStatus('pending')
    let response: Response<V>
    try {
      response = await onSubmit(snapshot, signal)
    } catch (reason) {
      if (request.finish(signal)) {
        setStatus('error')
        setError(() => reason)
        onError?.(reason)
      }
      return
    }
    if (response && Object.values(response).some(Boolean)) return invalid(response, 'server')
    if (request.finish(signal)) setStatus('success')
  }

  const allErrors = Object.assign(fields<V, string>(validate?.(values)), remote)
  const valid = !Object.values(allErrors).some(Boolean)
  const errors = fields<V, string>()
  for (const name of Object.keys(allErrors) as Names<V>[]) {
    if (allErrors[name] && (submitted || validateOn === 'change' || (validateOn === 'blur' && touched[name]))) {
      errors[name] = allErrors[name]
    }
  }
  return {
    values, touched, errors, error, setValue, touch, reset, submit, valid,
    status: status === 'invalid' && valid ? 'idle' : status,
    pending: status === 'pending', dirty: !sameValues(values, defaultValues),
    text: (name) => ({
      value: values[name] as string,
      onChangeText: (text) => setValue(name, text as V[typeof name]),
      onBlur: () => touch(name),
    }),
  }
}

export function Form<V extends object>({ children, ...options }: FormProps<V>) {
  return <>{children(useForm(options))}</>
}
