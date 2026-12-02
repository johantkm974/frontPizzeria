import { useEffect, useRef, useState } from 'react';
import { Upload, Trash2, Pencil, X, Image as ImageIcon } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import Toaster from '../../components/Toaster';
import { useAuth } from '../../context/AuthContext';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB (alineado con UploadProductoImagenRequest)

const EMPTY_FORM = {
  categoria_id: '',
  nombre: '',
  descripcion: '',
  precio: 36,
  activo: true,
};

export default function ProductosPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'ADMIN';
  const fileInputRef = useRef(null);

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [insumos, setInsumos] = useState([]);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [recetas, setRecetas] = useState([]);

  // Estado para manejo de imagen Cloudinary
  const [currentImageUrl, setCurrentImageUrl] = useState(null);
  const [currentPublicId, setCurrentPublicId] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [saving, setSaving] = useState(false);
  const [deletingImage, setDeletingImage] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const cargar = async () => {
    const [p, c, i] = await Promise.all([
      api.get('/admin/productos'),
      api.get('/admin/categorias-producto'),
      api.get('/insumos'),
    ]);
    setProductos(p.data);
    setCategorias(c.data);
    setInsumos(i.data);
    setForm((prev) =>
      !prev.categoria_id && c.data.length > 0
        ? { ...prev, categoria_id: String(c.data[0].id) }
        : prev
    );
  };

  useEffect(() => {
    cargar();
  }, []);

  // Liberar URL temporal de vista previa para evitar fugas de memoria
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const limpiarArchivoSeleccionado = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetFormulario = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoria_id: categorias.length > 0 ? String(categorias[0].id) : '',
    });
    setRecetas([]);
    setCurrentImageUrl(null);
    setCurrentPublicId(null);
    limpiarArchivoSeleccionado();
  };

  const iniciarEdicion = (producto) => {
    setMsg('');
    setErr('');
    limpiarArchivoSeleccionado();
    setEditingId(producto.id);
    setForm({
      categoria_id: String(producto.categoria_id),
      nombre: producto.nombre || '',
      descripcion: producto.descripcion || '',
      precio: Number(producto.precio),
      activo: Boolean(producto.activo),
    });
    setRecetas(
      (producto.recetas || []).map((r) => ({
        insumo_id: Number(r.insumo_id),
        cantidad_porciones: Number(r.cantidad_porciones),
      }))
    );
    setCurrentImageUrl(producto.imagen_url || null);
    setCurrentPublicId(producto.imagen_public_id || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileChange = (e) => {
    setErr('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setErr('Formato no permitido. Usa únicamente imágenes JPG, PNG o WEBP.');
      limpiarArchivoSeleccionado();
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setErr('La imagen supera el máximo permitido de 3 MB.');
      limpiarArchivoSeleccionado();
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const toggleInsumo = (insumoId) => {
    setRecetas((prev) =>
      prev.some((r) => r.insumo_id === insumoId)
        ? prev.filter((r) => r.insumo_id !== insumoId)
        : [...prev, { insumo_id: insumoId, cantidad_porciones: 1 }]
    );
  };

  const cambiarPorciones = (insumoId, valor) => {
    const qty = Math.max(1, Math.min(50, Number(valor) || 1));
    setRecetas((prev) =>
      prev.map((r) => (r.insumo_id === insumoId ? { ...r, cantidad_porciones: qty } : r))
    );
  };

  const guardarProducto = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');

    if (recetas.length === 0) {
      setErr('Debes seleccionar al menos un insumo para la receta.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        // 1. Actualizar datos comerciales y receta en JSON
        await api.put(`/admin/productos/${editingId}`, {
          categoria_id: Number(form.categoria_id),
          nombre: form.nombre.trim(),
          descripcion: form.descripcion.trim() || null,
          precio: Number(form.precio),
          activo: Boolean(form.activo),
          recetas,
        });

        // 2. Si seleccionó nueva foto, subirla a Cloudinary (revoca public_id anterior en backend)
        if (selectedFile) {
          const fd = new FormData();
          fd.append('imagen', selectedFile);
          const { data } = await api.post(`/admin/productos/${editingId}/imagen`, fd);
          setCurrentImageUrl(data.producto?.imagen_url || null);
          setCurrentPublicId(data.producto?.imagen_public_id || null);
          limpiarArchivoSeleccionado();
        }

        setMsg('Producto actualizado correctamente (y foto sincronizada con Cloudinary).');
      } else {
        // Creación: FormData permite enviar datos, receta e imagen opcional en una sola petición
        const fd = new FormData();
        fd.append('categoria_id', String(Number(form.categoria_id)));
        fd.append('nombre', form.nombre.trim());
        if (form.descripcion.trim()) fd.append('descripcion', form.descripcion.trim());
        fd.append('precio', String(Number(form.precio)));
        fd.append('activo', form.activo ? '1' : '0');
        fd.append('recetas', JSON.stringify(recetas));
        if (selectedFile) {
          fd.append('imagen', selectedFile);
        }

        await api.post('/admin/productos', fd);
        setMsg('Producto, receta e imagen registrados y auditados correctamente.');
        resetFormulario();
      }

      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'Error al guardar el producto.'));
    } finally {
      setSaving(false);
    }
  };

  const eliminarImagenCloudinary = async () => {
    if (!editingId || !currentImageUrl) return;
    setMsg('');
    setErr('');
    setDeletingImage(true);
    try {
      await api.delete(`/admin/productos/${editingId}/imagen`);
      setCurrentImageUrl(null);
      setCurrentPublicId(null);
      limpiarArchivoSeleccionado();
      setMsg('Imagen eliminada de Cloudinary y auditada correctamente.');
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo eliminar la imagen.'));
    } finally {
      setDeletingImage(false);
    }
  };

  const toggleActivoRapido = async (producto) => {
    setMsg('');
    setErr('');
    try {
      await api.put(`/admin/productos/${producto.id}`, { activo: !producto.activo });
      setMsg(`Producto «${producto.nombre}» ${producto.activo ? 'desactivado' : 'activado'}.`);
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo cambiar el estado del producto.'));
    }
  };

  const imagenMostrada = previewUrl || currentImageUrl;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Pizzas, Categorías, Recetas e Imágenes</h2>
          <p style={{ fontSize: '0.84rem', color: '#64748b' }}>
            Las fotos subidas se alojan en Cloudinary (CDN HTTPS) y se sincronizan en vivo con el Sitio Web y Android.
          </p>
        </div>
        {!isAdmin && <span className="badge badge-warning">Modo Solo Lectura (SUPERVISOR)</span>}
      </div>

      <Toaster msg={msg} err={err} onLimpiar={() => { setMsg(''); setErr(''); }} />

      <div className={isAdmin ? 'two-col' : ''}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Foto</th>
                <th>Producto / Categoría</th>
                <th>Precio</th>
                <th>Receta (Insumos y Porciones)</th>
                <th>Stock</th>
                {isAdmin && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {productos.map((p) => (
                <tr key={p.id} style={!p.activo ? { opacity: 0.6 } : undefined}>
                  <td>
                    {p.imagen_url ? (
                      <img src={p.imagen_url} alt={p.nombre} className="product-thumb" />
                    ) : (
                      <div className="product-thumb product-thumb-empty">
                        <ImageIcon size={18} />
                      </div>
                    )}
                  </td>
                  <td>
                    <strong>{p.nombre}</strong>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 3 }}>
                      <small style={{ color: '#64748b' }}>{p.categoria?.nombre}</small>
                      {!p.activo && <span className="badge badge-gray">INACTIVO</span>}
                      {p.imagen_public_id && <span className="badge badge-info">Cloudinary</span>}
                    </div>
                  </td>
                  <td>
                    <strong>S/ {Number(p.precio).toFixed(2)}</strong>
                  </td>
                  <td>
                    {p.recetas?.map((r) => (
                      <span
                        key={r.id}
                        className="badge badge-info"
                        style={{ marginRight: 4, marginBottom: 4 }}
                      >
                        {r.cantidad_porciones}x {r.insumo?.nombre}
                      </span>
                    ))}
                  </td>
                  <td>
                    <span className={`badge ${p.stock_disponible > 0 ? 'badge-success' : 'badge-danger'}`}>
                      {p.stock_disponible}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-info btn-sm"
                          onClick={() => iniciarEdicion(p)}
                        >
                          <Pencil size={13} /> Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => toggleActivoRapido(p)}
                        >
                          {p.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isAdmin && (
          <form onSubmit={guardarProducto} className="card">
            <div className="card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>{editingId ? `Editar Producto #${editingId}` : 'Nuevo Producto + Receta'}</h3>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={resetFormulario}
                  >
                    <X size={14} /> Cancelar
                  </button>
                )}
              </div>

              {/* Bloque de Imagen Cloudinary */}
              <div className="form-group">
                <label>Fotografía del producto (Cloudinary • JPG/PNG/WEBP • máx. 3 MB)</label>
                <div className="img-preview-box">
                  {imagenMostrada ? (
                    <img src={imagenMostrada} alt="Vista previa" className="img-preview-el" />
                  ) : (
                    <div className="img-preview-placeholder">
                      <ImageIcon size={28} />
                      <span>Sin imagen asignada</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
                    <label className="btn btn-info btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={14} />
                      {imagenMostrada ? 'Cambiar foto' : 'Seleccionar foto'}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                      />
                    </label>

                    {selectedFile && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={limpiarArchivoSeleccionado}
                      >
                        <X size={14} /> Quitar selección
                      </button>
                    )}

                    {editingId && currentImageUrl && !selectedFile && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={eliminarImagenCloudinary}
                        disabled={deletingImage}
                      >
                        <Trash2 size={14} /> {deletingImage ? 'Eliminando...' : 'Eliminar foto'}
                      </button>
                    )}
                  </div>

                  {selectedFile && (
                    <small style={{ color: '#1e40af', display: 'block', marginTop: 4 }}>
                      Archivo listo: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB) — se subirá al guardar.
                    </small>
                  )}
                  {!selectedFile && currentPublicId && (
                    <small style={{ color: '#64748b', display: 'block', marginTop: 4 }}>
                      Cloudinary ID: <code>{currentPublicId}</code>
                    </small>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>Categoría</label>
                <select
                  value={form.categoria_id}
                  onChange={(e) => setForm({ ...form, categoria_id: e.target.value })}
                  required
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Nombre</label>
                <input
                  className="input"
                  required
                  maxLength={120}
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Descripción</label>
                <textarea
                  rows="2"
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div className="form-group">
                  <label>Precio (S/)</label>
                  <input
                    className="input"
                    type="number"
                    step="0.50"
                    min="1"
                    required
                    value={form.precio}
                    onChange={(e) => setForm({ ...form, precio: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Visible en Web</label>
                  <select
                    value={form.activo ? '1' : '0'}
                    onChange={(e) => setForm({ ...form, activo: e.target.value === '1' })}
                  >
                    <option value="1">ACTIVO</option>
                    <option value="0">INACTIVO</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Insumos que consume la receta</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem' }}>
                  {insumos.map((ins) => {
                    const active = recetas.some((r) => r.insumo_id === ins.id);
                    return (
                      <button
                        type="button"
                        key={ins.id}
                        onClick={() => toggleInsumo(ins.id)}
                        className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        {ins.nombre}
                      </button>
                    );
                  })}
                </div>

                {recetas.length > 0 && (
                  <div className="recipe-list">
                    {recetas.map((r) => {
                      const insumo = insumos.find((i) => i.id === r.insumo_id);
                      return (
                        <div key={r.insumo_id} className="recipe-row">
                          <span>{insumo?.nombre || `Insumo #${r.insumo_id}`}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <input
                              className="input"
                              type="number"
                              min="1"
                              max="50"
                              style={{ width: 68, padding: '0.28rem 0.45rem' }}
                              value={r.cantidad_porciones}
                              onChange={(e) => cambiarPorciones(r.insumo_id, e.target.value)}
                            />
                            <small style={{ color: '#64748b' }}>porc.</small>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving
                  ? 'Guardando y sincronizando...'
                  : editingId
                    ? 'Actualizar Producto y Foto'
                    : 'Guardar Pizza y Receta'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
