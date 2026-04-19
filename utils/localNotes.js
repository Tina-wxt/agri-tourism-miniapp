/**
 * 本地/首页笔记数据：与云帖子 id 区分，供首页热门与详情兜底展示
 */

const DEFAULT_HOME_NOTES = [
  {
    id: 101,
    title: '南溪古镇一日慢游',
    content: '沿着水道走一圈，傍晚的光线非常美。',
    image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png',
    likes: 128,
    location: '南溪古镇'
  },
  {
    id: 102,
    title: '水上杉林打卡路线',
    content: '早上9点前人最少，拍出来最通透。',
    image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林1.jpg',
    likes: 96,
    location: '水上杉林'
  },
  {
    id: 103,
    title: '德溪园农庄午后',
    content: '可以采摘也可以喝茶，适合亲子。',
    image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg',
    likes: 84,
    location: '德溪园农庄'
  },
  {
    id: 104,
    title: '里湖古街夜色散步',
    content: '晚饭后在古街慢慢走，灯光和人文氛围都很舒服。',
    image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png',
    likes: 72,
    location: '里湖镇'
  }
]

const DEFAULT_AVATAR = '/images/用户.png'

/** 论坛云函数失败时的示例（与 forum.js 一致，便于详情页识别） */
const FORUM_SAMPLE_LIST = [
  {
    id: 'sample1',
    user: { avatar: DEFAULT_AVATAR, nickname: '南溪游客' },
    content: '南溪水乡真的太美了！古镇的石桥、流水、人家，每一处都是风景。',
    images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png'],
    location: '南溪古镇',
    time: '1小时前',
    likes: 25,
    comments: 8,
    shares: 3,
    isLiked: false
  },
  {
    id: 'sample2',
    user: { avatar: DEFAULT_AVATAR, nickname: '摄影爱好者' },
    content: '水上杉林的倒影太震撼了，早上的光线特别柔和，拍出来的照片像画一样。',
    images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林1.jpg'],
    location: '水上杉林',
    time: '3小时前',
    likes: 18,
    comments: 5,
    shares: 2,
    isLiked: false
  },
  {
    id: 'sample3',
    user: { avatar: DEFAULT_AVATAR, nickname: '美食达人' },
    content: '德溪园农庄的农产品超级新鲜！现摘现吃的感觉太棒了，孩子们玩得很开心。',
    images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg'],
    location: '德溪园农庄',
    time: '6小时前',
    likes: 12,
    comments: 4,
    shares: 1,
    isLiked: false
  },
  {
    id: 'sample4',
    user: { avatar: DEFAULT_AVATAR, nickname: '散步爱好者' },
    content: '里湖古街晚上特别适合散步，街巷安静又有烟火气。',
    images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png'],
    location: '里湖镇',
    time: '8小时前',
    likes: 9,
    comments: 2,
    shares: 1,
    isLiked: false
  }
]

function normalizeCard(raw) {
  if (!raw) return null
  const id = raw.id
  const image =
    raw.image ||
    (raw.images && raw.images[0]) ||
    ''
  const title = raw.title || (raw.content && raw.content.slice(0, 22) + (raw.content.length > 22 ? '…' : '')) || '笔记'
  const tagList = Array.isArray(raw.tags) ? raw.tags.filter(Boolean) : []
  const tagText = tagList.length ? `#${tagList.slice(0, 2).join(' #')}` : '#游玩分享'
  return {
    id,
    title,
    content: raw.content || '',
    image,
    likes: raw.likes != null ? raw.likes : 0,
    location: raw.location || '南溪水乡',
    tags: tagList,
    tagText
  }
}

/**
 * 首页热门区列表：用户发布的 communityPosts 优先，再接默认笔记（去重）
 */
function getHomeHotList() {
  const stored = wx.getStorageSync('communityPosts') || []
  const ids = new Set(stored.map((n) => String(n.id)))
  const tail = DEFAULT_HOME_NOTES.filter((d) => !ids.has(String(d.id)))
  const merged = [...stored, ...tail].map(normalizeCard).filter(Boolean)
  return merged
}

/**
 * 详情页：本地/示例数据 -> post-detail 所需结构
 */
function normalizeForDetail(raw) {
  if (!raw) return null
  const images = []
  if (raw.images && raw.images.length) {
    raw.images.forEach((u) => u && images.push(u))
  } else if (raw.image) {
    images.push(raw.image)
  }

  const userName = raw.userName || (raw.user && raw.user.nickname) || '不知道是谁'
  const userAvatar = raw.userAvatar || (raw.user && raw.user.avatar) || DEFAULT_AVATAR
  let createTime = raw.createTime
  if (!createTime && raw.time) {
    createTime = new Date().toISOString()
  }
  if (!createTime) createTime = new Date().toISOString()

  return {
    _id: String(raw.id),
    userName,
    userAvatar,
    createTime,
    content: raw.content || raw.title || '',
    tags: raw.tags || [],
    location: raw.location || '',
    locationDetail: raw.locationDetail || null,
    images,
    relatedName: raw.relatedName || '',
    relatedType: raw.relatedType || '',
    relatedId: raw.relatedId || '',
    likes: raw.likes != null ? raw.likes : 0,
    comments: raw.comments != null ? raw.comments : 0,
    views: raw.views != null ? raw.views : 0,
    rating: raw.rating,
    isLiked: !!raw.isLiked
  }
}

function findRawNoteById(id) {
  const key = String(id)
  const community = wx.getStorageSync('communityPosts') || []
  const mine = wx.getStorageSync('myPosts') || []
  let found = community.find((n) => String(n.id) === key)
  if (found) return found
  found = mine.find((n) => String(n.id) === key)
  if (found) return found
  found = DEFAULT_HOME_NOTES.find((n) => String(n.id) === key)
  if (found) return found
  found = FORUM_SAMPLE_LIST.find((n) => String(n.id) === key)
  return found || null
}

function getLocalDetail(id) {
  const raw = findRawNoteById(id)
  return raw ? normalizeForDetail(raw) : null
}

function isLikelyCloudPostId(id) {
  const s = String(id || '')
  return /^[a-f0-9]{24}$/i.test(s)
}

module.exports = {
  DEFAULT_HOME_NOTES,
  FORUM_SAMPLE_LIST,
  getHomeHotList,
  getLocalDetail,
  isLikelyCloudPostId,
  normalizeForDetail,
  normalizeCard
}
