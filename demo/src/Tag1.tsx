import React from 'react';
import styles from './Tag1.module.css';

interface Tag1Props {
    id: number;
    name: string;
    position: string;
    email: string;
    phone: string;
    avatar?: string;
    onEdit?: (id: number) => void;
    onDelete?: (id: number) => void;
}

const Tag1: React.FC<Tag1Props> = ({
  id,
  name,
  position,
  email,
  phone,
  avatar,
  onEdit,
  onDelete,
}) => {
  return (
    <div className= {styles.Tag1}>
        <img style={{ width: '100px', height: '100px' }} src={avatar} alt={name} />      <div className="user-info">
        <h3>{name}</h3>
        <p>{position}</p>
        <p>{email}</p>
        <p>{phone}</p>
      </div>
      <div className={styles.userActions}>
        <button onClick={() => onEdit?.(id)}>编辑</button>
        <button onClick={() => onDelete?.(id)}>删除</button>
      </div>
    </div>
  );
};

export default Tag1;