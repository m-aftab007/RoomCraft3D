// From Uiverse.io by adamgiebl - https://uiverse.io/adamgiebl/pink-chicken-70
// MIT License, Copyright (c) adamgiebl (Adam Giebl)
//
// The log in and log out buttons. The styles are in SlideButton.css.
//   to       makes it a link to that page (the landing page's "Log In");
//            leave it out for a normal button
//   icon     name of an Icon shown before the text
//   small    the smaller size, for the page headers
//   wide     fills its row (the login form)
//   ...rest  type, onClick, disabled and so on go to the <button>

import { Link } from 'react-router'
import Icon from '../Icon.jsx'
import './SlideButton.css'

const SlideButton = ({ to, icon, small = false, wide = false, children, ...rest }) => {
  const className =
    'slide-button' + (small ? ' slide-button--small' : '') + (wide ? ' slide-button--wide' : '')

  const label = (
    <span className="slide-button__label">
      {icon && <Icon name={icon} className="slide-button__icon" />}
      {children}
    </span>
  )

  if (to) {
    return (
      <Link to={to} className={className}>
        {label}
      </Link>
    )
  }
  return (
    <button type="button" className={className} {...rest}>
      {label}
    </button>
  )
}

export default SlideButton
