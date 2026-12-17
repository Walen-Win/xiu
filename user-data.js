(() => {
  'use strict';

  const fileName = 'xiu-saves.json';
  const format = 'xiu-user-data';
  const version = 1;
  const storeName = 'directory';
  const handleKey = 'user';
  const maxFileSize = 16 * 1024 * 1024;
  const canLink = typeof window.showDirectoryPicker === 'function';
  let directory = null;
  let queue = Promise.resolve();

  function directoryStorage(mode, operation) {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        resolve(undefined);
        return;
      }
      const open = window.indexedDB.open('xiu-user-directory', 1);
      open.onupgradeneeded = () => open.result.createObjectStore(storeName);
      open.onerror = () => reject(open.error);
      open.onblocked = () => resolve(undefined);
      open.onsuccess = () => {
        const database = open.result;
        const transaction = database.transaction(storeName, mode);
        const request = operation(transaction.objectStore(storeName));
        transaction.oncomplete = () => { database.close(); resolve(request.result); };
        transaction.onabort = () => { database.close(); reject(transaction.error); };
      };
    });
  }

  function encode(state) {
    return JSON.stringify({ format, version, state }, null, 2) + '\n';
  }

  async function read(file) {
    if (file.size > maxFileSize) throw new Error('存档文件过大。');
    const data = JSON.parse(await file.text());
    if (data?.format === format) {
      if (data.version !== version || !Array.isArray(data.state?.saves) || !data.state.saves.length) {
        throw new Error('存档版本或内容无法识别。');
      }
      return data.state;
    }
    if (Array.isArray(data?.saves)) return data;
    throw new Error('存档文件格式无法识别。');
  }

  async function readDirectory(handle) {
    let fileHandle;
    try {
      fileHandle = await handle.getFileHandle(fileName);
    } catch (error) {
      if (error.name === 'NotFoundError') return { handle, state: null };
      throw error;
    }
    return { handle, state: await read(await fileHandle.getFile()) };
  }

  async function chooseDirectory() {
    const handle = await window.showDirectoryPicker({ id: 'xiu-user', mode: 'readwrite' });
    if (handle.name.toLowerCase() !== 'user') throw new Error('请选择《秀》项目内的 User 文件夹。');
    return readDirectory(handle);
  }

  async function reconnect() {
    if (!canLink) return null;
    const saved = await directoryStorage('readonly', store => store.get(handleKey));
    if (!saved || await saved.queryPermission({ mode: 'readwrite' }) !== 'granted') return null;
    return readDirectory(saved);
  }

  function connect(handle) {
    directory = handle;
    void directoryStorage('readwrite', store => store.put(handle, handleKey)).catch(() => {});
  }

  function save(state) {
    if (!directory) return Promise.resolve();
    const target = directory;
    const contents = encode(state);
    const write = queue.then(async () => {
      if (target !== directory) return;
      const file = await target.getFileHandle(fileName, { create: true });
      const stream = await file.createWritable();
      try {
        await stream.write(contents);
        await stream.close();
      } catch (error) {
        await stream.abort().catch(() => {});
        throw error;
      }
    }).catch(error => {
      if (target !== directory) return;
      directory = null;
      throw error;
    });
    queue = write.catch(() => {});
    return write;
  }

  function download(state) {
    const url = URL.createObjectURL(new Blob([encode(state)], { type: 'application/json;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.XiuUserData = {
    fileName, canLink, chooseDirectory, reconnect, connect, read, save, download,
    isConnected: () => Boolean(directory),
  };
})();
