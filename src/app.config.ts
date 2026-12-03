export default defineAppConfig({
  pages: [
    'pages/login/index',
    'pages/index/index',
    'pages/stats/index',
    'pages/category/index',
    'pages/record/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#ffffff',
    navigationBarTitleText: '记账本',
    navigationBarTextStyle: 'black',
    backgroundColor: '#f4f5f7'
  },
  tabBar: {
    color: '#9aa0aa',
    selectedColor: '#2f6bff',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '账单',
        iconPath: 'assets/tabbar/bill.png',
        selectedIconPath: 'assets/tabbar/bill-active.png'
      },
      {
        pagePath: 'pages/stats/index',
        text: '统计',
        iconPath: 'assets/tabbar/stats.png',
        selectedIconPath: 'assets/tabbar/stats-active.png'
      },
      {
        pagePath: 'pages/category/index',
        text: '类型',
        iconPath: 'assets/tabbar/type.png',
        selectedIconPath: 'assets/tabbar/type-active.png'
      }
    ]
  }
})
