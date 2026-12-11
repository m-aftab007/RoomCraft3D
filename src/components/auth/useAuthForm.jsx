// The small amount of bookkeeping every form in the log in popup needs:
// the field values, which fields were left (blurred) and what is wrong with
// each one.
//
// A field's message only shows once the user has typed in it and left it,
// or has pressed the button, so nobody is told off while still typing, or
// for an empty field they only clicked past.
//
//   initial   the starting values, e.g. { email: '', password: '' }
//   rules     a check per field (authRules.jsx)
//   onChange  optional, told about every change (the popup uses it to keep
//             the email when switching tabs)
//
// field(name) returns the props for an <AuthField>; check() marks every field
// as left and says whether the form can be sent.

import { useState } from 'react'

const useAuthForm = (initial, rules, onChange) => {
  const [values, setValues] = useState(initial)
  const [left, setLeft] = useState({})

  const problems = {}
  for (const name in rules) problems[name] = rules[name](values[name])

  const field = (name) => ({
    name,
    value: values[name],
    error: left[name] ? problems[name] : '',
    onChange: (event) => {
      const value = event.target.value
      setValues((old) => ({ ...old, [name]: value }))
      onChange?.(name, value)
    },
    onBlur: (event) => event.target.value && setLeft((old) => ({ ...old, [name]: true })),
  })

  const check = () => {
    setLeft(Object.fromEntries(Object.keys(rules).map((name) => [name, true])))
    return Object.values(problems).every((problem) => !problem)
  }

  return { values, field, check }
}

export default useAuthForm
