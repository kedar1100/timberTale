import { getDeviceId } from './idevice'

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'X-Device-Id': getDeviceId(),
      ...(options.headers || {}),
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`)
  }

  return data
}

export function getCategories() {
  return request('/api/categories')
}

export function getProducts({ category, q } = {}) {
  const params = new URLSearchParams()
  if (category) params.set('category', category)
  if (q) params.set('q', q)
  const query = params.toString()
  return request(`/api/products${query ? `?${query}` : ''}`)
}

export function getProduct(id) {
  return request(`/api/products/${id}`)
}

export function getConfiguration(productId) {
  return request(`/api/configurations/${productId}`)
}

export function saveConfig(body) {
  return request('/api/configurations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function resetConfig(productId){
  return request(`/api/configurations/${productId}`,
    {method: 'DELETE'
      
    })
}