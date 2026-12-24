import React, { useId, useRef } from 'react';
import { X } from 'lucide-react';
import { SIZE_GUIDE } from '../../data/sizeGuide.js';
import styles from './SizeGuide.module.css';

const toCm = (inches) => inches.replace(/[\d.]+/g, (value) => Math.round(value * 2.54));

const SizeGuide = ({ category, buttonClassName }) => {
  const dialog = useRef(null);
  const titleId = useId();
  const guide = SIZE_GUIDE[category];
  if (!guide) return null;

  return (
    <>
      <button type="button" className={buttonClassName} onClick={() => dialog.current.showModal()}>Size Guide</button>
      {/* The content fills the dialog, so a click on the dialog itself is a click outside. */}
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClick={(event) => event.target === dialog.current && dialog.current.close()}>
        <div className={styles.content}>
          <div className={styles.heading}>
            <h2 id={titleId}>{guide.title}</h2>
            <button type="button" className={styles.closeButton} onClick={() => dialog.current.close()} aria-label="Close size guide"><X aria-hidden="true" size={20} /></button>
          </div>
          <table className={styles.table}>
            <thead>
              <tr>{guide.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
            </thead>
            <tbody>
              {guide.rows.map(([size, ...measurements]) => (
                <tr key={size}>
                  <th scope="row">{size}</th>
                  {measurements.map((inches, index) => (
                    <td key={guide.columns[index + 1]}>{inches} in <span>{toCm(inches)} cm</span></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <ul className={styles.notes}>
            <li>Measure your body, not your clothes, and keep the tape level and a little loose.</li>
            <li>Between two sizes? Choose the larger one for a looser fit.</li>
            {category !== 'kids' && <li>Number sizes on trousers, such as 32, are the waist in inches.</li>}
            <li>This is a general guide. Fit can differ from one product to another.</li>
          </ul>
        </div>
      </dialog>
    </>
  );
};

export default SizeGuide;
