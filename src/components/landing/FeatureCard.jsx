// From Uiverse.io by Admin12121 - https://uiverse.io/Admin12121/little-catfish-39
// MIT License, Copyright (c) Admin12121 (Admin12121)
//
// One card of the features grid on the landing page. The styles are in
// FeatureCard.css.
//
// The original card also had a "Read More" button. It is left out: there
// is no page for it to open, and a button that leads nowhere would
// over-promise.
//
// picture is what the feature looks like, made by the app itself (see
// tools/makeLanding.jsx).

import Icon from '../Icon.jsx'
import './FeatureCard.css'

const FeatureCard = ({ icon, title, text, picture }) => {
  return (
    <div className="feature-card">
      <div className="feature-card__bubble" aria-hidden="true" />
      <div className="feature-card__words">
        <div className="feature-card__icon">
          <Icon name={icon} className="h-6 w-6" />
        </div>
        <h3 className="feature-card__title">{title}</h3>
        <p className="feature-card__text">{text}</p>
      </div>
      <div className="feature-card__picture">
        <img src={picture} alt="" loading="lazy" />
      </div>
    </div>
  )
}

export default FeatureCard
