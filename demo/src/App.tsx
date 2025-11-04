import { useState } from 'react'
import UserCard from './Tag1.tsx'
import CategoryCard from './Tag3.tsx';
import Tag2 from './Tag2.tsx';
import avatarImg from './assets/avatar.webp';
import goodsImg from './assets/goods.jpg';

import './App.css'

function App() {

  const [goodsCount, setGoodsCount] = useState(10);
  const categories = [
    {
      name: "电子产品",
      productCount: 120,
      description: "最新款智能手机、笔记本电脑与配件。",
    },
    {
      name: "生鲜水果",
      productCount: 80,
      description: "新鲜健康的水果蔬菜，每日直供。",
    },
    {
      name: "时尚服饰",
      productCount: 200,
      description: "流行服装、鞋帽与配饰，展现个人魅力。",
    },
  ];
  return (
    <>
     <UserCard
      id={1}
      name="张三"
      avatar={avatarImg}
      position="前端开发"
      email="zhangsan@example.com"
      phone="13800000000"
      onEdit={(id) => alert(`编辑用户ID: ${id}`)}
      onDelete={(id) => alert(`删除用户ID: ${id}`)}
    />
    <Tag2
      goodsCount={goodsCount}
      setGoodsCount={setGoodsCount}
      goodsImg={goodsImg}
    />
    <div style={{display:'flex', flexWrap:'wrap', gap:'20px', marginTop:'40px'}}>
      {categories.map((category, index) => (
        <CategoryCard
          key={index}
          name={category.name}
          productCount={category.productCount}
          description={category.description}
        />
      ))}
    </div>
    </>
  )
}

export default App
