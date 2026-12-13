import { memo } from 'react';
import styles from '../home.module.css';

function Copyright() {
  return (
    <footer className={styles.footer}>
      © {new Date().getFullYear()} Mitchell Thomas
    </footer>
  );
}

export default memo(Copyright);
