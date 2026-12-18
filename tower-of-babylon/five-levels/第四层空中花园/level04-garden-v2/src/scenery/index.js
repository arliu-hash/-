import { shoal } from './pool.js'
import { arrangements } from './pack.js'
import { dress } from './placement.js'
import { weaving } from './pigments.js'
import { flight, shower } from './flight.js'

export function seasons(scene, u, forms) {
  const swim = shoal(u)
  const crown = scene.getObjectByName('Corolla'),
    orbit = scene.getObjectByName('Orrery')
  const batch = arrangements(forms, weaving(u, crown, orbit))
  dress(batch.place)
  const plants = batch.build()
  scene.add(plants.obj)
  const swarm = flight(scene, forms, u)
  const rain = shower(scene, u, forms.Petal)
  for (const [id, g] of Object.entries(forms))
    if (!['Sunmoth', 'Swift', 'Petal'].includes(id)) g.dispose()
  return {
    visit(p, t) {
      swarm.visit(p, t)
      rain.release(p, t)
    },
    update(t, dt, s, camera, eye, away, xr) {
      swim(dt, t, s)
      crown.updateMatrix()
      orbit.updateMatrix()
      plants.cull(camera, xr)
      swarm.update(t, dt, s, eye, away, xr)
      rain.update(s, xr)
    },
  }
}
