// From Uiverse.io by Admin12121 - https://uiverse.io/Admin12121/little-catfish-39
// MIT License, Copyright (c) Admin12121 (Admin12121)
//
// One card of the features grid on the landing page. The styles are in
// FeatureCard.css.
//
// The original card also had a "Read More" button. It is left out: there
// is no page for it to open, and a button that leads nowhere would
// over-promise.

import Icon from '../Icon.jsx'
import './FeatureCard.css'

const FeatureCard = ({ icon, title, text }) => {
  return (
    <div className="feature-card">
      <div className="feature-card__bubble" aria-hidden="true" />
      <div className="feature-card__icon">
        <Icon name={icon} className="h-7 w-7" />
      </div>
      <h3 className="feature-card__title">{title}</h3>
      <p className="feature-card__text">{text}</p>
    </div>
  )
}

export default FeatureCard
