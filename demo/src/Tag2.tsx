import React from "react";
import styles from './Tag2.module.css';

interface Tag2Props {
    goodsImg: string;
    goodsCount: number;
    setGoodsCount?: (count: number) => void;
}

const Tag2: React.FC<Tag2Props> = ({
    goodsImg,
    goodsCount,
    setGoodsCount,
}) => {
    return (
        <>
            <div className={styles.goodsInfo}>
                <p>供应商：供应商A</p>
                <p>库存：{goodsCount}</p>
            </div>
            <div className={styles.goodsImage}>
                <img style={{ width: '300px', height: '100px' }} src={goodsImg}/>
            </div>
            <button onClick={() => alert('收藏成功！！')} >收藏</button>
            <button onClick={() => setGoodsCount?.(goodsCount! + 1)}>库存加一</button>
            <button onClick={() => setGoodsCount?.(goodsCount! - 1)}>库存减一</button>
            {/* 库存<10时显示警告） */}
            {goodsCount! < 10 && <p>库存不足</p>}
        </>
    );
};

export default Tag2;