// 测试AI API连接
const axios = require('axios');

async function testAIConnection() {
  try {
    console.log('测试AI API连接...');
    
    const response = await axios.post(
      'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
      {
        model: 'qwen3-8b-20250429',
        messages: [
          {
            role: 'user',
            content: '你好，请简单介绍一下普宁的南溪水乡景区'
          }
        ],
        stream: false,
        max_tokens: 500
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer 7f7157e3-a14b-4164-bd11-8a751da7acbd'
        },
        timeout: 60000
      }
    );
    
    console.log('✅ AI API连接成功！');
    console.log('响应状态:', response.status);
    console.log('响应数据:', JSON.stringify(response.data, null, 2));
    
    if (response.data && response.data.choices && response.data.choices[0]) {
      console.log('✅ AI返回内容:', response.data.choices[0].message.content);
    }
    
  } catch (error) {
    console.error('❌ AI API连接失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

testAIConnection();
