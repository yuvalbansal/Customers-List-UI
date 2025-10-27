# 🧑‍💻 Author Information

**Author:** Yuval Bansal  
**Education:** Indian Institute of Technology, Kanpur (IIT Kanpur)  
**LinkedIn:** [linkedin.com/in/yuval-bansal-01465b212](https://www.linkedin.com/in/yuval-bansal-01465b212)  

---

# 🧾 Campus Frontend Assignment 2025 - Customers List UI

A **React + Vite** app that efficiently handles **1 million customer records** with **infinite scroll**, **debounced search**, and **sortable columns**.  
Deployed here: 👉 **[https://customers-list-ui.vercel.app/](https://customers-list-ui.vercel.app/)**

---

## ⚙️ Prerequisites

- Node.js **22+** (with ESM & Worker support)
- npm / yarn
- Modern browser with **IndexedDB** (Chrome, Firefox, Edge, Safari)
- Recommended: 8GB+ RAM (use IndexedDB mode if limited)

---

## 🚀 How to Run Locally

1. **Clone & install dependencies**

   ```bash
   git clone https://github.com/yuvalbansal/Customers-List-UI.git
   cd customers-list-ui
   npm install

   ```

2. **Start development server**

   ```bash
   npm run dev
   ```

   - Runs at: [http://localhost:5173](http://localhost:5173)

3. **Build & preview production**

   ```bash
   npm run build
   npm run preview
   ```

> On first load, data generation begins automatically (1M records).
> Progress bar appears until generation completes, then the table becomes interactive.

## 🧮 Dataset Configuration

To change total rows generated, update:

```
/customers-list-ui/src/services/dataService.js
```

```js
const PLACEHOLDER_TOTAL = 1000000; // change this to any number
```

---

## 🧱 File Structure

```
src/
├── App.jsx
├── main.jsx
├── components/
│   ├── CustomerRow.jsx
│   ├── CustomersTable.jsx
│   ├── FiltersDropdown.jsx
│   ├── SearchBar.jsx
│   └── TableHeader.jsx
├── services/
│   ├── dataService.js
│   └── idb.js
├── styles/
│   ├── base.css
│   └── table.css
└── workers/
    ├── dataWorker.js
    └── searchWorker.js
```

---

## 🌟 Features & How Requirements Are Met

| Requirement                   | Implementation                                                                                |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| **1M record generation**      | `dataWorker.js` creates synthetic dataset (1,000,000 records) in chunks to avoid blocking UI. |
| **Table view**                | `CustomersTable.jsx` + `CustomerRow.jsx` render a performant virtualized table.               |
| **30 rows per page**          | Uses `ROWS_PER_PAGE = 30` and loads more dynamically during scroll.                           |
| **Infinite scroll**           | Virtualized rendering with top/bottom spacers ensures smooth scrolling.                       |
| **Search (debounced 250ms)**  | `SearchBar.jsx` + `searchWorker.js` implement case-insensitive search with progress feedback. |
| **Sort (asc/desc)**           | `TableHeader.jsx` toggles sorting via `dataService.sortData()`.                               |
| **Static filters dropdown**   | `FiltersDropdown.jsx` provides dummy UI (no logic as required).                               |
| **Sticky header & row hover** | Implemented in `table.css` for better UX.                                                     |
| **Performance**               | Web Workers, virtual scrolling, IndexedDB storage keep main thread responsive.                |

---
