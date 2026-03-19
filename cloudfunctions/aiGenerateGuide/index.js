// index.js - 仅构造 prompt，网络请求由前端 wx.request 完成
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event, context) => {
  const {
    depart='外地', days=2, adults=2, children=0,
    noBudget=true, budgetMin='', budgetMax='',
    prefTags=[], spots=[], freeText=''
  } = event

  const peopleDesc = adults + '成人' + (children > 0 ? children + '儿童' : '')
  const budgetDesc = noBudget ? '不限预算' : ('人均' + budgetMin + '-' + budgetMax + '元')
  const tagNames   = (Array.isArray(prefTags) ? prefTags : []).filter(t => t.on).map(t => t.name).join('、') || '综合游览'
  const spotNames  = (Array.isArray(spots) ? spots : []).filter(s => s.on).map(s => s.name).join('、') || '南溪水乡、德安里古寨'
  const extra      = freeText ? ('\n补充：' + freeText) : ''

  const prompt = '为' + depart + '出发的' + peopleDesc + '生成广东普宁南溪水乡' + days +
    '天旅游攻略。预算：' + budgetDesc + '，偏好：' + tagNames + '，景点：' + spotNames + '。' + extra +
    '\n每天格式：## 第X天 主题\n上午/中午/下午/晚上安排和打卡点。最后加温馨提示3条。简洁实用。'

  return { success: true, prompt, days, tagNames, spotNames }
}
