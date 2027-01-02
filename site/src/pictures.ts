/** The address of a picture in public/pictures. */
export const picture = (name: string) => `${import.meta.env.BASE_URL}pictures/${name}.webp`

/** Gets a picture ahead of time, so it shows right away. */
export function loadPicture(name: string) {
  const image = new Image()
  image.src = picture(name)
  return image.decode()
}
