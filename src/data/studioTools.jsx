// The three tools of the AI Studio, for the tabs of the Studio and for the
// cards on the landing page and on the Studio's own start page. The pictures
// are made by tools/makeLanding.jsx.

const studioTools = [
  {
    to: '/studio/designer',
    icon: 'chat',
    name: 'Room Designer',
    title: 'Ask for the best layout',
    text: 'Say how large the room is and what should be in it. You get up to three layouts that leave space to walk, each with its reasons.',
    picture: '/landing/studio-designer.webp',
  },
  {
    to: '/studio/models',
    icon: 'cube',
    name: 'Model Maker',
    title: 'Build your own furniture',
    text: 'Describe a piece and it is made in 3D. Then change its length, legs, wood, cloth and colour until it is the one you meant.',
    picture: '/landing/studio-models.webp',
  },
  {
    to: '/studio/images',
    icon: 'image',
    name: 'Image Studio',
    title: 'Turn a picture into a model',
    text: 'Let the AI draw a piece, or use a photo of your own. Either one can become a 3D model that stands in your room.',
    picture: '/landing/studio-images.webp',
  },
]

export default studioTools
