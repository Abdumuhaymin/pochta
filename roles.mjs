export const roles = {
  mijoz: {name:'Mijoz', key:'customer', port:5101, intro:'Jo‘natma yarating va uning holatini kuzating.', stages:[0,1,2,3,4,5]},
  qabul: {name:'Qabul qiluvchi', key:'intake', port:5102, intro:'Jo‘natmani qabul qiling va shtrix-kodli yorliqni chop eting.', stages:[0,1], actions:{0:'Qabul qilish'}},
  saralash: {name:'Saralovchi', key:'sorter', port:5103, intro:'Shtrix-kodni skanerlang va jo‘natmani saralang.', stages:[1,2], actions:{1:'Saralandi'}},
  ombor: {name:'Omborchi', key:'warehouse', port:5104, intro:'Omborga kirim qiling va kuryerga topshiring.', stages:[2,3,4], actions:{2:'Omborga kirim',3:'Kuryerga topshirish'}},
  yetkazish: {name:'Yetkazuvchi', key:'courier', port:5105, intro:'Manzilni Yandex Maps’da oching va yetkazilganini belgilang.', stages:[4,5], actions:{4:'Yetkazildi'}}
};
export const statuses=['Qabul kutilmoqda','Qabul qilindi','Saralandi','Omborda','Yetkazilmoqda','Yetkazildi'];
