const cloud = require('wx-server-sdk')
const https = require('https')
const http = require('http')
const crypto = require('crypto')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const MAX_IMAGES = 6

exports.main = async (event) => {
  const db = cloud.database()
  const wxContext = cloud.getWXContext()

  const imageUrls = Array.isArray(event?.imageUrls) ? event.imageUrls.filter(Boolean) : []
  const conversationId = event?.conversationId || ''
  const chatId = event?.chatId || ''

  if (!imageUrls.length) {
    return { success: true, images: [], message: 'no images' }
  }

  const pickedUrls = imageUrls.slice(0, MAX_IMAGES)
  const results = []

  for (let i = 0; i < pickedUrls.length; i++) {
    const sourceUrl = pickedUrls[i]
    try {
      const downloaded = await downloadImage(sourceUrl)
      const ext = detectExt(downloaded.contentType, sourceUrl)
      const hash = crypto.createHash('md5').update(sourceUrl).digest('hex').slice(0, 12)
      const cloudPath = `ai-chat-images/${wxContext.OPENID || 'anonymous'}/${Date.now()}_${i}_${hash}.${ext}`

      const uploadRes = await cloud.uploadFile({
        cloudPath,
        fileContent: downloaded.buffer
      })

      const doc = {
        _openid: wxContext.OPENID || '',
        conversationId,
        chatId,
        sourceUrl,
        cloudFileID: uploadRes.fileID,
        cloudPath,
        size: downloaded.buffer.length,
        contentType: downloaded.contentType || '',
        createdAt: Date.now()
      }

      let recordId = ''
      try {
        const addRes = await db.collection('ai_chat_images').add({ data: doc })
        recordId = addRes._id
      } catch (dbErr) {
        console.error('save db failed:', dbErr)
      }

      results.push({
        success: true,
        sourceUrl,
        fileID: uploadRes.fileID,
        recordId
      })
    } catch (err) {
      console.error('save one image failed:', sourceUrl, err)
      results.push({
        success: false,
        sourceUrl,
        error: err?.message || 'save failed'
      })
    }
  }

  return {
    success: true,
    images: results
  }
}

function detectExt(contentType, sourceUrl) {
  const ct = String(contentType || '').toLowerCase()
  if (ct.includes('png')) return 'png'
  if (ct.includes('webp')) return 'webp'
  if (ct.includes('gif')) return 'gif'
  if (ct.includes('bmp')) return 'bmp'
  if (ct.includes('jpeg') || ct.includes('jpg')) return 'jpg'

  const m = String(sourceUrl || '').match(/\.([a-zA-Z0-9]{2,5})(\?|$)/)
  if (m && m[1]) return m[1].toLowerCase()
  return 'jpg'
}

function downloadImage(url, redirectTimes = 0) {
  return new Promise((resolve, reject) => {
    if (!/^https?:\/\//i.test(url)) {
      return reject(new Error('invalid image url'))
    }

    if (redirectTimes > 3) {
      return reject(new Error('too many redirects'))
    }

    const client = url.startsWith('https://') ? https : http
    const req = client.get(url, (res) => {
      const status = res.statusCode || 0

      if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
        const nextUrl = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).toString()
        res.resume()
        return resolve(downloadImage(nextUrl, redirectTimes + 1))
      }

      if (status < 200 || status >= 300) {
        res.resume()
        return reject(new Error(`download failed: HTTP ${status}`))
      }

      const chunks = []
      res.on('data', (chunk) => chunks.push(chunk))
      res.on('end', () => {
        const buffer = Buffer.concat(chunks)
        if (!buffer.length) return reject(new Error('empty image buffer'))
        resolve({
          buffer,
          contentType: res.headers['content-type'] || ''
        })
      })
    })

    req.on('error', (err) => reject(err))
    req.setTimeout(12000, () => {
      req.destroy(new Error('download timeout'))
    })
  })
}
