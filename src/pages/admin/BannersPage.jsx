import { useEffect, useRef, useState } from 'react';
import { Upload, Trash2, Pencil, X, Image as ImageIcon, Plus, RotateCcw, ArrowUp, ArrowDown } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import Toaster from '../../components/Toaster';
import useConfirmacion from '../../components/Confirmacion';
import { useAuth } from '../../context/AuthContext';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB (alineado con UploadBannerImagenRequest)

const EMPTY_FORM = {
  kicker: '',
  titulo: '',
  texto: '',
  cta_texto: '',
  cta_enlace: '#menu',
  posicion: '',
  activo: true,
  fecha_inicio: '',
  fecha_fin: '',
};

export default function BannersPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'ADMIN';
  const fileInputRef = useRef(null);

  const [banners, setBanners] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [currentImageUrl, setCurrentImageUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [saving, setSaving] = useState(false);
  const [deletingImage, setDeletingImage] = useState(false);
  const [restaurando, setRestaurando] = useState(false);
  const [moviendoId, setMoviendoId] = useState(null);
  const [eliminandoId, setEliminandoId] = useState(null);
  const [purgando, setPurgando] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const { confirmar, dialogo } = useConfirmacion();

  const cargar = async () => {
    const { data } = await api.get('/admin/banners');
    setBanners(Array.isArray(data) ? data : []);
  };

  useEffect(() => { cargar().catch((e) => setErr(extractErrorMessage(e, 'No se pudieron cargar los banners.'))); }, []);

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const limpiarArchivo = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetFormulario = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setCurrentImageUrl(null);
    limpiarArchivo();
  };

  const iniciarEdicion = (b) => {
    setMsg('');
    setErr('');
    limpiarArchivo();
    setEditingId(b.id);
    setForm({
      kicker: b.kicker || '',
      titulo: b.titulo || '',
      texto: b.texto || '',
      cta_texto: b.cta_texto || '',
      cta_enlace: b.cta_enlace || '',
      posicion: Number(b.posicion) > 0 ? Number(b.posicion) : '',
      activo: Boolean(b.activo),
      fecha_inicio: b.fecha_inicio ? String(b.fecha_inicio).slice(0, 10) : '',
      fecha_fin: b.fecha_fin ? String(b.fecha_fin).slice(0, 10) : '',
    });
    setCurrentImageUrl(b.imagen_url || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileChange = (e) => {
    setErr('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setErr('Formato no permitido. Usa únicamente imágenes JPG, PNG o WEBP.');
      limpiarArchivo();
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setErr('La imagen supera el máximo permitido de 3 MB.');
      limpiarArchivo();
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const agregarCampo = (fd, key, valor) => {
    if (valor === '' || valor === null || valor === undefined) return;
    fd.append(key, String(valor));
  };

  const guardar = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');

    if (!form.titulo.trim()) {
      setErr('El título del banner es obligatorio.');
      return;
    }

    setSaving(true);
    try {
      // Sin orden indicado, el banner queda al final de la lista.
      const posicionCalculada = Number(form.posicion) > 0 ? Number(form.posicion) : banners.length + 1;

      if (editingId) {
        await api.put(`/admin/banners/${editingId}`, {
          kicker: form.kicker.trim() || null,
          titulo: form.titulo.trim(),
          texto: form.texto.trim() || null,
          cta_texto: form.cta_texto.trim() || null,
          cta_enlace: form.cta_enlace.trim() || null,
          posicion: posicionCalculada,
          activo: Boolean(form.activo),
          fecha_inicio: form.fecha_inicio || null,
          fecha_fin: form.fecha_fin || null,
        });

        if (selectedFile) {
          const fd = new FormData();
          fd.append('imagen', selectedFile);
          const { data } = await api.post(`/admin/banners/${editingId}/imagen`, fd);
          setCurrentImageUrl(data.banner?.imagen_url || null);
          limpiarArchivo();
        }

        setMsg('Banner actualizado correctamente.');
      } else {
        const fd = new FormData();
        fd.append('titulo', form.titulo.trim());
        agregarCampo(fd, 'kicker', form.kicker.trim());
        agregarCampo(fd, 'texto', form.texto.trim());
        agregarCampo(fd, 'cta_texto', form.cta_texto.trim());
        agregarCampo(fd, 'cta_enlace', form.cta_enlace.trim());
        fd.append('posicion', String(posicionCalculada));
        fd.append('activo', form.activo ? '1' : '0');
        agregarCampo(fd, 'fecha_inicio', form.fecha_inicio);
        agregarCampo(fd, 'fecha_fin', form.fecha_fin);
        if (selectedFile) fd.append('imagen', selectedFile);

        await api.post('/admin/banners', fd);
        setMsg('Banner creado y publicado en el sitio web.');
        resetFormulario();
      }

      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo guardar el banner.'));
    } finally {
      setSaving(false);
    }
  };

  const eliminarImagen = async () => {
    if (!editingId || !currentImageUrl) return;
    setMsg('');
    setErr('');
    setDeletingImage(true);
    try {
      await api.delete(`/admin/banners/${editingId}/imagen`);
      setCurrentImageUrl(null);
      limpiarArchivo();
      setMsg('Imagen eliminada de Cloudinary.');
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo eliminar la imagen.'));
    } finally {
      setDeletingImage(false);
    }
  };

  const desactivar = async (b) => {
    const ok = await confirmar({
      titulo: 'Desactivar banner',
      mensaje: `¿Desactivar el banner «${b.titulo}»?`,
      detalle: ['Dejará de mostrarse en el sitio web.', 'Puedes volver a activarlo cuando quieras.'],
      icono: 'alerta',
      textoOk: 'Desactivar',
    });
    if (!ok) return;
    setMsg('');
    setErr('');
    try {
      await api.delete(`/admin/banners/${b.id}`);
      setMsg(`Banner «${b.titulo}» desactivado.`);
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo desactivar el banner.'));
    }
  };

  /**
   * Devuelve los 3 banners por defecto a su estado original (texto, imagen,
   * orden y activo). Los banners creados por el admin NO se eliminan.
   */
  const restaurarDefaults = async () => {
    const ok = await confirmar({
      titulo: 'Restaurar banners por defecto',
      mensaje: '¿Restaurar los 3 banners por defecto?',
      detalle: [
        'Volverán tal cual estaban (texto, imagen externa y orden).',
        'Si les habías subido una imagen propia, esa se elimina de Cloudinary.',
        'Los banners que hayas creado tú se mantienen.',
      ],
      icono: 'restaurar',
      textoOk: 'Restaurar',
    });
    if (!ok) return;

    setMsg('');
    setErr('');
    setRestaurando(true);
    try {
      const { data } = await api.post('/admin/banners/restaurar');
      setMsg(data.message || 'Banners por defecto restaurados.');
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudieron restaurar los banners por defecto.'));
    } finally {
      setRestaurando(false);
    }
  };

  /**
   * Mueve un banner una posición arriba/abajo. El servidor renumera el orden
   * 1..N, así que nunca quedan huecos ni posiciones repetidas.
   */
  const mover = async (b, direccion) => {
    setMsg('');
    setErr('');
    setMoviendoId(b.id);
    try {
      const { data } = await api.patch(`/admin/banners/${b.id}/mover`, { direccion });
      setMsg(data.message || 'Orden actualizado.');
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo cambiar la posición.'));
    } finally {
      setMoviendoId(null);
    }
  };

  /**
   * Restaura UN solo banner por defecto a su estado original.
   * Solo aparece para los 3 por defecto (los demás dan 422 en el servidor).
   */
  const restaurarUno = async (b) => {
    const ok = await confirmar({
      titulo: 'Restaurar banner',
      mensaje: `¿Restaurar el banner «${b.titulo}»?`,
      detalle: [
        'Volverá tal cual estaba originalmente (texto, imagen y estado).',
        'Si le habías subido una imagen propia, esa se elimina de Cloudinary.',
      ],
      icono: 'restaurar',
      textoOk: 'Restaurar',
    });
    if (!ok) return;

    setMsg('');
    setErr('');
    setRestaurando(true);
    try {
      const { data } = await api.post(`/admin/banners/${b.id}/restaurar`);
      setMsg(data.message || 'Banner restaurado.');
      if (editingId === b.id) resetFormulario();
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo restaurar el banner.'));
    } finally {
      setRestaurando(false);
    }
  };

  /**
   * Borrado físico de un banner YA desactivado (junto con su imagen).
   * Si está activo, el servidor responde 422.
   */
  const eliminarPermanente = async (b) => {
    const ok = await confirmar({
      titulo: 'Eliminar definitivamente',
      mensaje: `¿Eliminar DEFINITIVAMENTE el banner «${b.titulo}»?`,
      detalle: [
        'Se borra de la base de datos y su imagen se elimina de Cloudinary.',
        'Esta acción no se puede deshacer.',
      ],
      textoOk: 'Eliminar',
    });
    if (!ok) return;

    setMsg('');
    setErr('');
    setEliminandoId(b.id);
    try {
      const { data } = await api.delete(`/admin/banners/${b.id}/permanente`);
      setMsg(data.message || 'Banner eliminado.');
      if (editingId === b.id) resetFormulario();
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo eliminar el banner.'));
    } finally {
      setEliminandoId(null);
    }
  };

  /** Elimina de golpe todos los banners desactivados (y sus imágenes). */
  const purgarInactivos = async () => {
    const n = banners.filter((b) => !b.activo).length;
    if (n === 0) return;

    const ok = await confirmar({
      titulo: 'Purgar banners desactivados',
      mensaje: `¿Eliminar los ${n} banner(s) desactivados?`,
      detalle: [
        'Se borran de la base de datos y sus imágenes se eliminan de Cloudinary.',
        'Esta acción no se puede deshacer.',
      ],
      textoOk: `Eliminar ${n}`,
    });
    if (!ok) return;

    setMsg('');
    setErr('');
    setPurgando(true);
    try {
      const { data } = await api.delete('/admin/banners/inactivos');
      setMsg(data.message || 'Banners desactivados eliminados.');
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudieron eliminar los banners desactivados.'));
    } finally {
      setPurgando(false);
    }
  };

  const inactivos = banners.filter((b) => !b.activo).length;
  const indiceDe = (id) => banners.findIndex((b) => b.id === id);

  const imagenMostrada = previewUrl || currentImageUrl;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Banners del Sitio Web</h2>
          <p style={{ fontSize: '0.84rem', color: '#64748b' }}>
            Imágenes en Cloudinary adaptadas al tamaño del banner: orden con las flechas ↑↓, CTA y rango de vigencia.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {isAdmin && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={restaurarDefaults}
                disabled={restaurando}
                title="Volver a los 3 banners originales"
              >
                <RotateCcw size={15} />
                {restaurando ? 'Restaurando...' : 'Restaurar por defecto'}
              </button>
              {inactivos > 0 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={purgarInactivos}
                  disabled={purgando}
                  title="Borrar los banners que ya no se muestran"
                >
                  <Trash2 size={15} />
                  {purgando ? 'Eliminando...' : `Eliminar desactivados (${inactivos})`}
                </button>
              )}
            </>
          )}
          {!isAdmin && <span className="badge badge-warning">Modo Solo Lectura (SUPERVISOR)</span>}
        </div>
      </div>

      <Toaster msg={msg} err={err} onLimpiar={() => { setMsg(''); setErr(''); }} />
      {dialogo}

      <div className={isAdmin ? 'two-col' : ''}>
        <div className="table-wrap table-compact">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Imagen</th>
                <th>Título / Texto</th>
                <th>CTA</th>
                <th>Vigencia</th>
                <th>Estado</th>
                {isAdmin && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {banners.length === 0 && (
                <tr><td colSpan="7">Sin banners registrados.</td></tr>
              )}
              {banners.map((b) => (
                <tr key={b.id} style={!b.activo ? { opacity: 0.6 } : undefined}>
                  <td><strong>{b.posicion}</strong></td>
                  <td>
                    {b.imagen_url ? (
                      <img src={b.imagen_url} alt={b.titulo} className="product-thumb" />
                    ) : (
                      <div className="product-thumb product-thumb-empty"><ImageIcon size={18} /></div>
                    )}
                  </td>
                  <td>
                    <strong>{b.titulo}</strong>
                    {b.codigo && <span className="badge badge-gray" style={{ marginLeft: 6 }}>DEFAULT</span>}
                    {b.kicker && <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{b.kicker}</div>}
                    <div style={{ fontSize: '0.78rem', color: '#94a3b8', maxWidth: 260 }}>
                      {(b.texto || '').slice(0, 90)}{(b.texto || '').length > 90 ? '…' : ''}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-info">{b.cta_texto || '—'}</span>
                    <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>{b.cta_enlace || '—'}</div>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    {(b.fecha_inicio || b.fecha_fin)
                      ? `${b.fecha_inicio ? String(b.fecha_inicio).slice(0, 10) : '…'} → ${b.fecha_fin ? String(b.fecha_fin).slice(0, 10) : '…'}`
                      : 'Sin límite'}
                  </td>
                  <td>
                    <span className={`badge ${b.activo ? 'badge-success' : 'badge-gray'}`}>
                      {b.activo ? 'PUBLICADO' : 'INACTIVO'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '2px 6px' }}
                            onClick={() => mover(b, 'arriba')}
                            disabled={moviendoId !== null || indiceDe(b.id) <= 0}
                            title="Subir una posición"
                            aria-label={`Subir ${b.titulo}`}
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '2px 6px' }}
                            onClick={() => mover(b, 'abajo')}
                            disabled={moviendoId !== null || indiceDe(b.id) >= banners.length - 1}
                            title="Bajar una posición"
                            aria-label={`Bajar ${b.titulo}`}
                          >
                            <ArrowDown size={13} />
                          </button>
                        </div>

                        <button type="button" className="btn btn-info btn-sm" onClick={() => iniciarEdicion(b)}>
                          <Pencil size={13} /> Editar
                        </button>

                        {b.activo ? (
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => desactivar(b)}>
                            Desactivar
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => eliminarPermanente(b)}
                            disabled={eliminandoId === b.id}
                            title="Borrarlo definitivamente (solo si está desactivado)"
                          >
                            <Trash2 size={13} /> {eliminandoId === b.id ? 'Borrando...' : 'Eliminar'}
                          </button>
                        )}

                        {b.codigo && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => restaurarUno(b)}
                            disabled={restaurando}
                            title="Devolver este banner a su contenido original"
                          >
                            <RotateCcw size={13} /> Restaurar
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isAdmin && (
          <form onSubmit={guardar} className="card">
            <div className="card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>{editingId ? `Editar Banner #${editingId}` : 'Nuevo Banner'}</h3>
                {editingId && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={resetFormulario}>
                    <X size={14} /> Cancelar
                  </button>
                )}
              </div>

              <div className="form-group">
                <label>Imagen del banner (Cloudinary • JPG/PNG/WEBP • máx. 3 MB)</label>
                <div className="img-preview-box banner-preview-box">
                  {imagenMostrada ? (
                    <img src={imagenMostrada} alt="Vista previa del banner" className="img-preview-el banner-preview-el" />
                  ) : (
                    <div className="img-preview-placeholder">
                      <ImageIcon size={28} />
                      <span>Sin imagen asignada (se adapta al tamaño del banner)</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
                    <label className="btn btn-info btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={14} />
                      {imagenMostrada ? 'Cambiar imagen' : 'Seleccionar imagen'}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                      />
                    </label>

                    {selectedFile && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={limpiarArchivo}>
                        <X size={14} /> Quitar selección
                      </button>
                    )}

                    {editingId && currentImageUrl && !selectedFile && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={eliminarImagen}
                        disabled={deletingImage}
                      >
                        <Trash2 size={14} /> {deletingImage ? 'Eliminando...' : 'Eliminar imagen'}
                      </button>
                    )}
                  </div>

                  {selectedFile && (
                    <small style={{ color: '#1e40af', display: 'block', marginTop: 4 }}>
                      Archivo listo: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB) — se subirá al guardar.
                    </small>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>Antetítulo (kicker)</label>
                <input
                  className="input"
                  maxLength={120}
                  value={form.kicker}
                  onChange={(e) => setForm({ ...form, kicker: e.target.value })}
                  placeholder="Ej. Horno de leña · Masa artesanal"
                />
              </div>

              <div className="form-group">
                <label>Título *</label>
                <input
                  className="input"
                  required
                  maxLength={160}
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  placeholder="Ej. Pizzas Artesanales al Horno"
                />
              </div>

              <div className="form-group">
                <label>Texto</label>
                <textarea
                  rows="3"
                  maxLength={500}
                  value={form.texto}
                  onChange={(e) => setForm({ ...form, texto: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div className="form-group">
                  <label>Texto del botón</label>
                  <input
                    className="input"
                    maxLength={60}
                    value={form.cta_texto}
                    onChange={(e) => setForm({ ...form, cta_texto: e.target.value })}
                    placeholder="Ver el menú"
                  />
                </div>
                <div className="form-group">
                  <label>Enlace</label>
                  <input
                    className="input"
                    maxLength={255}
                    value={form.cta_enlace}
                    onChange={(e) => setForm({ ...form, cta_enlace: e.target.value })}
                    placeholder="#menu o /seguimiento"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div className="form-group">
                  <label>Orden de exhibición (vacío = al final)</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="9999"
                    placeholder="Ej. 4"
                    value={form.posicion}
                    onChange={(e) => setForm({ ...form, posicion: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Estado</label>
                  <select
                    value={form.activo ? '1' : '0'}
                    onChange={(e) => setForm({ ...form, activo: e.target.value === '1' })}
                  >
                    <option value="1">PUBLICADO</option>
                    <option value="0">OCULTO</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div className="form-group">
                  <label>Visible desde</label>
                  <input
                    className="input"
                    type="date"
                    value={form.fecha_inicio}
                    onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Visible hasta</label>
                  <input
                    className="input"
                    type="date"
                    value={form.fecha_fin}
                    onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })}
                  />
                </div>
              </div>

              <button className="btn btn-primary" type="submit" disabled={saving}>
                <Plus size={15} />
                {saving ? 'Guardando...' : editingId ? 'Actualizar Banner' : 'Crear Banner'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
