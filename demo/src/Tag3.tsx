import React, { useState } from "react";
import styles from './Tag3.module.css';

export interface Tag3Props {
  name: string;
  productCount: number;
  description: string;
}

const Tag3: React.FC<Tag3Props> = ({
  name,
  productCount,
  description,
}) => {
  const [showDetail, setShowDetail] = useState(false);

  return (
    <>
      {/* 分类卡片 */}
      <div
        onClick={() => setShowDetail(true)}
        className={styles.Tag3Card}
      >
        <div>
          <span>
            🛍️
          </span>
          <h2>{name}</h2>
        </div>
      </div>

      {/* 弹出详情框 */}
      {showDetail && (
        <div>
          <div>
            <button
              onClick={() => setShowDetail(false)}
            >
              ×
            </button>
            <div>
              <span>
                🛍️
              </span>
              <h3>{name}</h3>
            </div>
            <p>{description}</p>
            <p>
              当前分类共有 <strong>{productCount}</strong> 个商品。
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default Tag3;
